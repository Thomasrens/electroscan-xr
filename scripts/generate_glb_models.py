"""Generate valid multi-part glTF 2.0 binary (.glb) 3D models for ElectroScan XR."""

import json
import math
import os
import struct


def make_box(sx, sy, sz, tx=0.0, ty=0.0, tz=0.0):
    """Return (positions, normals, indices) for an axis-aligned box."""
    hx, hy, hz = sx / 2.0, sy / 2.0, sz / 2.0
    faces = [
        # +Z
        ((0, 0, 1), [(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)]),
        # -Z
        ((0, 0, -1), [(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)]),
        # +X
        ((1, 0, 0), [(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)]),
        # -X
        ((-1, 0, 0), [(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)]),
        # +Y
        ((0, 1, 0), [(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)]),
        # -Y
        ((0, -1, 0), [(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)]),
    ]
    positions, normals, indices = [], [], []
    for f_idx, (n, verts) in enumerate(faces):
        base = f_idx * 4
        for vx, vy, vz in verts:
            positions.append((vx + tx, vy + ty, vz + tz))
            normals.append(n)
        indices.extend([base, base + 1, base + 2, base, base + 2, base + 3])
    return positions, normals, indices


def make_cylinder(radius, height, segments=20, axis="y", tx=0.0, ty=0.0, tz=0.0):
    """Return (positions, normals, indices) for a closed cylinder."""
    positions, normals, indices = [], [], []
    half = height / 2.0

    def orient(x, y, z):
        if axis == "z":
            return (x, z, y)
        if axis == "x":
            return (y, x, z)
        return (x, y, z)

    # Side ring
    side_start = 0
    for i in range(segments + 1):
        theta = (i / segments) * 2.0 * math.pi
        cx, cz = math.cos(theta), math.sin(theta)
        for y in (-half, half):
            px, py, pz = orient(cx * radius, y, cz * radius)
            nx, ny, nz = orient(cx, 0.0, cz)
            positions.append((px + tx, py + ty, pz + tz))
            normals.append((nx, ny, nz))

    for i in range(segments):
        a = side_start + i * 2
        b = a + 1
        c = a + 2
        d = a + 3
        indices.extend([a, c, b, b, c, d])

    # Caps
    for sign in (1.0, -1.0):
        center_idx = len(positions)
        cx, cy, cz = orient(0.0, sign * half, 0.0)
        nx, ny, nz = orient(0.0, sign, 0.0)
        positions.append((cx + tx, cy + ty, cz + tz))
        normals.append((nx, ny, nz))

        ring_start = len(positions)
        for i in range(segments + 1):
            theta = (i / segments) * 2.0 * math.pi
            px, py, pz = orient(math.cos(theta) * radius, sign * half, math.sin(theta) * radius)
            positions.append((px + tx, py + ty, pz + tz))
            normals.append((nx, ny, nz))

        for i in range(segments):
            if sign > 0:
                indices.extend([center_idx, ring_start + i + 1, ring_start + i])
            else:
                indices.extend([center_idx, ring_start + i, ring_start + i + 1])

    return positions, normals, indices


def build_glb(parts, output_path):
    """
    Build a .glb file from a list of parts:
    {
      "name": str,
      "geometry": (positions, normals, indices),
      "color": [r, g, b, a],
      "metallic": float,
      "roughness": float,
      "emissive": [r, g, b] (optional),
      "translation": [x, y, z] (optional),
      "rotation": [x, y, z, w] (optional)
    }
    """
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    materials = []
    meshes = []
    nodes = []

    def append_bytes(data_bytes, target):
        # Align to 4 bytes
        while len(bin_chunks) % 4 != 0:
            bin_chunks.append(0)
        offset = len(bin_chunks)
        bin_chunks.extend(data_bytes)
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(data_bytes),
            "target": target,
        })
        return bv_idx

    for idx, part in enumerate(parts):
        positions, normals, indices = part["geometry"]

        pos_bytes = b"".join(struct.pack("<3f", *p) for p in positions)
        norm_bytes = b"".join(struct.pack("<3f", *n) for n in normals)
        idx_bytes = b"".join(struct.pack("<H", i) for i in indices)

        min_pos = [min(p[axis] for p in positions) for axis in range(3)]
        max_pos = [max(p[axis] for p in positions) for axis in range(3)]

        pos_bv = append_bytes(pos_bytes, 34962)
        norm_bv = append_bytes(norm_bytes, 34962)
        idx_bv = append_bytes(idx_bytes, 34963)

        pos_acc = len(accessors)
        accessors.append({
            "bufferView": pos_bv,
            "componentType": 5126,
            "count": len(positions),
            "type": "VEC3",
            "min": min_pos,
            "max": max_pos,
        })
        norm_acc = len(accessors)
        accessors.append({
            "bufferView": norm_bv,
            "componentType": 5126,
            "count": len(normals),
            "type": "VEC3",
        })
        idx_acc = len(accessors)
        accessors.append({
            "bufferView": idx_bv,
            "componentType": 5123,
            "count": len(indices),
            "type": "SCALAR",
        })

        mat = {
            "name": f"{part['name']}_mat",
            "pbrMetallicRoughness": {
                "baseColorFactor": part.get("color", [0.8, 0.8, 0.8, 1.0]),
                "metallicFactor": part.get("metallic", 0.5),
                "roughnessFactor": part.get("roughness", 0.4),
            },
        }
        if "emissive" in part:
            mat["emissiveFactor"] = part["emissive"]
        mat_idx = len(materials)
        materials.append(mat)

        mesh_idx = len(meshes)
        meshes.append({
            "name": part["name"],
            "primitives": [{
                "attributes": {
                    "POSITION": pos_acc,
                    "NORMAL": norm_acc,
                },
                "indices": idx_acc,
                "material": mat_idx,
            }],
        })

        node = {"name": part["name"], "mesh": mesh_idx}
        if "translation" in part:
            node["translation"] = part["translation"]
        if "rotation" in part:
            node["rotation"] = part["rotation"]
        nodes.append(node)

    root_idx = len(nodes)
    nodes.append({
        "name": "RootAssembly",
        "children": list(range(len(parts))),
    })

    gltf = {
        "asset": {"version": "2.0", "generator": "ElectroScan XR Model Generator"},
        "scene": 0,
        "scenes": [{"nodes": [root_idx]}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(bin_chunks)}],
    }

    while len(bin_chunks) % 4 != 0:
        bin_chunks.append(0)

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_length = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    header = struct.pack("<3I", 0x46546C67, 2, total_length)
    json_header = struct.pack("<2I", len(json_bytes), 0x4E4F534A)
    bin_header = struct.pack("<2I", len(bin_chunks), 0x004E4942)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "wb") as f:
        f.write(header)
        f.write(json_header)
        f.write(json_bytes)
        f.write(bin_header)
        f.write(bin_chunks)


def quat_x(deg):
    rad = math.radians(deg) / 2.0
    return [math.sin(rad), 0.0, 0.0, math.cos(rad)]


def quat_z(deg):
    rad = math.radians(deg) / 2.0
    return [0.0, 0.0, math.sin(rad), math.cos(rad)]


def generate_all(models_dir):
    # 1. Smartphone
    smartphone_parts = [
        {"name": "chassis_frame", "geometry": make_box(0.82, 1.68, 0.085), "color": [0.16, 0.2, 0.28, 1.0], "metallic": 0.88, "roughness": 0.28},
        {"name": "oled_display", "geometry": make_box(0.76, 1.58, 0.014), "translation": [0.0, 0.0, 0.045], "color": [0.04, 0.14, 0.24, 1.0], "metallic": 0.2, "roughness": 0.12, "emissive": [0.03, 0.18, 0.32]},
        {"name": "battery_core", "geometry": make_box(0.62, 1.12, 0.04), "translation": [0.0, -0.08, 0.0], "color": [0.12, 0.55, 0.42, 1.0], "metallic": 0.35, "roughness": 0.45, "emissive": [0.02, 0.12, 0.08]},
        {"name": "camera_island", "geometry": make_box(0.32, 0.34, 0.03), "translation": [-0.2, 0.58, -0.055], "color": [0.1, 0.12, 0.16, 1.0], "metallic": 0.75, "roughness": 0.3},
        {"name": "camera_lens_main", "geometry": make_cylinder(0.06, 0.035, 20, "z"), "translation": [-0.26, 0.65, -0.075], "color": [0.05, 0.08, 0.14, 1.0], "metallic": 0.92, "roughness": 0.12, "emissive": [0.02, 0.12, 0.24]},
        {"name": "camera_lens_ultra", "geometry": make_cylinder(0.055, 0.035, 20, "z"), "translation": [-0.14, 0.51, -0.075], "color": [0.05, 0.08, 0.14, 1.0], "metallic": 0.92, "roughness": 0.12, "emissive": [0.02, 0.12, 0.24]},
        {"name": "usbc_port", "geometry": make_box(0.14, 0.04, 0.035), "translation": [0.0, -0.84, 0.0], "color": [0.72, 0.78, 0.86, 1.0], "metallic": 0.95, "roughness": 0.2},
    ]
    build_glb(smartphone_parts, os.path.join(models_dir, "smartphone.glb"))

    # 2. Laptop
    laptop_parts = [
        {"name": "base_chassis", "geometry": make_box(2.0, 0.08, 1.38), "translation": [0.0, -0.35, 0.12], "color": [0.22, 0.25, 0.31, 1.0], "metallic": 0.85, "roughness": 0.28},
        {"name": "keyboard_deck", "geometry": make_box(1.72, 0.02, 0.62), "translation": [0.0, -0.305, -0.08], "color": [0.07, 0.09, 0.12, 1.0], "metallic": 0.25, "roughness": 0.65, "emissive": [0.02, 0.08, 0.14]},
        {"name": "trackpad", "geometry": make_box(0.68, 0.012, 0.42), "translation": [0.0, -0.305, 0.48], "color": [0.16, 0.19, 0.24, 1.0], "metallic": 0.65, "roughness": 0.22},
        {"name": "cooling_heatsink", "geometry": make_box(1.3, 0.035, 0.32), "translation": [0.0, -0.35, -0.25], "color": [0.72, 0.42, 0.2, 1.0], "metallic": 0.92, "roughness": 0.25},
        {"name": "display_lid", "geometry": make_box(2.0, 1.3, 0.055), "translation": [0.0, 0.26, -0.62], "rotation": quat_x(-12), "color": [0.2, 0.23, 0.29, 1.0], "metallic": 0.88, "roughness": 0.25},
        {"name": "display_panel", "geometry": make_box(1.86, 1.16, 0.016), "translation": [0.0, 0.26, -0.59], "rotation": quat_x(-12), "color": [0.04, 0.16, 0.28, 1.0], "metallic": 0.15, "roughness": 0.1, "emissive": [0.04, 0.22, 0.38]},
    ]
    build_glb(laptop_parts, os.path.join(models_dir, "laptop.glb"))

    # 3. Headphones
    headphones_parts = [
        {"name": "headband_arch", "geometry": make_box(1.24, 0.12, 0.22), "translation": [0.0, 0.72, 0.0], "color": [0.14, 0.17, 0.23, 1.0], "metallic": 0.45, "roughness": 0.55},
        {"name": "left_yoke", "geometry": make_box(0.1, 0.72, 0.12), "translation": [-0.66, 0.34, 0.0], "rotation": quat_z(-8), "color": [0.68, 0.74, 0.82, 1.0], "metallic": 0.9, "roughness": 0.24},
        {"name": "right_yoke", "geometry": make_box(0.1, 0.72, 0.12), "translation": [0.66, 0.34, 0.0], "rotation": quat_z(8), "color": [0.68, 0.74, 0.82, 1.0], "metallic": 0.9, "roughness": 0.24},
        {"name": "left_earcup_shell", "geometry": make_cylinder(0.36, 0.22, 24, "x"), "translation": [-0.72, -0.12, 0.0], "color": [0.12, 0.15, 0.2, 1.0], "metallic": 0.65, "roughness": 0.32},
        {"name": "right_earcup_shell", "geometry": make_cylinder(0.36, 0.22, 24, "x"), "translation": [0.72, -0.12, 0.0], "color": [0.12, 0.15, 0.2, 1.0], "metallic": 0.65, "roughness": 0.32},
        {"name": "left_cushion", "geometry": make_cylinder(0.34, 0.12, 24, "x"), "translation": [-0.56, -0.12, 0.0], "color": [0.06, 0.08, 0.11, 1.0], "metallic": 0.1, "roughness": 0.85},
        {"name": "right_cushion", "geometry": make_cylinder(0.34, 0.12, 24, "x"), "translation": [0.56, -0.12, 0.0], "color": [0.06, 0.08, 0.11, 1.0], "metallic": 0.1, "roughness": 0.85},
        {"name": "left_driver_ring", "geometry": make_cylinder(0.16, 0.04, 20, "x"), "translation": [-0.84, -0.12, 0.0], "color": [0.12, 0.8, 0.9, 1.0], "metallic": 0.8, "roughness": 0.2, "emissive": [0.04, 0.28, 0.36]},
        {"name": "right_driver_ring", "geometry": make_cylinder(0.16, 0.04, 20, "x"), "translation": [0.84, -0.12, 0.0], "color": [0.12, 0.8, 0.9, 1.0], "metallic": 0.8, "roughness": 0.2, "emissive": [0.04, 0.28, 0.36]},
    ]
    build_glb(headphones_parts, os.path.join(models_dir, "headphones.glb"))

    # 4. Microcontroller
    mcu_parts = [
        {"name": "pcb_substrate", "geometry": make_box(1.56, 0.06, 0.92), "color": [0.05, 0.34, 0.22, 1.0], "metallic": 0.25, "roughness": 0.45},
        {"name": "soc_processor", "geometry": make_box(0.42, 0.08, 0.42), "translation": [-0.08, 0.06, 0.0], "color": [0.08, 0.09, 0.12, 1.0], "metallic": 0.4, "roughness": 0.35},
        {"name": "rf_shield_can", "geometry": make_box(0.34, 0.09, 0.44), "translation": [0.46, 0.065, 0.0], "color": [0.76, 0.8, 0.85, 1.0], "metallic": 0.94, "roughness": 0.22},
        {"name": "usbc_connector", "geometry": make_box(0.24, 0.11, 0.28), "translation": [-0.72, 0.08, 0.0], "color": [0.78, 0.82, 0.88, 1.0], "metallic": 0.95, "roughness": 0.18},
        {"name": "gpio_header_north", "geometry": make_box(1.16, 0.18, 0.09), "translation": [0.04, -0.05, -0.36], "color": [0.88, 0.68, 0.22, 1.0], "metallic": 0.95, "roughness": 0.2},
        {"name": "gpio_header_south", "geometry": make_box(1.16, 0.18, 0.09), "translation": [0.04, -0.05, 0.36], "color": [0.88, 0.68, 0.22, 1.0], "metallic": 0.95, "roughness": 0.2},
        {"name": "status_led_array", "geometry": make_box(0.14, 0.05, 0.08), "translation": [-0.46, 0.05, 0.26], "color": [0.15, 0.95, 0.6, 1.0], "metallic": 0.1, "roughness": 0.2, "emissive": [0.08, 0.6, 0.35]},
    ]
    build_glb(mcu_parts, os.path.join(models_dir, "microcontroller.glb"))

    # 5. Smartwatch
    smartwatch_parts = [
        {"name": "watch_case", "geometry": make_box(0.84, 0.98, 0.22), "color": [0.22, 0.26, 0.34, 1.0], "metallic": 0.9, "roughness": 0.22},
        {"name": "oled_face", "geometry": make_box(0.72, 0.86, 0.03), "translation": [0.0, 0.0, 0.11], "color": [0.04, 0.15, 0.26, 1.0], "metallic": 0.15, "roughness": 0.1, "emissive": [0.04, 0.26, 0.42]},
        {"name": "digital_crown", "geometry": make_cylinder(0.085, 0.1, 18, "x"), "translation": [0.47, 0.18, 0.0], "color": [0.82, 0.45, 0.24, 1.0], "metallic": 0.92, "roughness": 0.22},
        {"name": "optical_hr_sensor", "geometry": make_cylinder(0.22, 0.05, 20, "z"), "translation": [0.0, 0.0, -0.125], "color": [0.12, 0.9, 0.55, 1.0], "metallic": 0.3, "roughness": 0.15, "emissive": [0.05, 0.42, 0.22]},
        {"name": "band_top", "geometry": make_box(0.56, 0.72, 0.08), "translation": [0.0, 0.82, -0.02], "color": [0.1, 0.13, 0.18, 1.0], "metallic": 0.1, "roughness": 0.82},
        {"name": "band_bottom", "geometry": make_box(0.56, 0.72, 0.08), "translation": [0.0, -0.82, -0.02], "color": [0.1, 0.13, 0.18, 1.0], "metallic": 0.1, "roughness": 0.82},
    ]
    build_glb(smartwatch_parts, os.path.join(models_dir, "smartwatch.glb"))


if __name__ == "__main__":
    script_dir = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(script_dir)
    out_dir = os.path.join(project_root, "public", "models")
    generate_all(out_dir)
    print(f"Generated 5 .glb models in {out_dir}")
