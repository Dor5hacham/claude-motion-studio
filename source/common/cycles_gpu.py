# Copyright (c) 2026 Dor5hacham d5shacham@gmail.com
# SPDX-License-Identifier: MIT

# Picks the Cycles GPU backend in Blender: CYCLES_DEVICE if set (a backend name or CPU), else HIP, OptiX, CUDA, Metal, oneAPI.
import os

import bpy

GPU_BACKENDS = ("HIP", "OPTIX", "CUDA", "METAL", "ONEAPI")


def pick_gpu():
    prefs = bpy.context.preferences.addons["cycles"].preferences
    want = os.environ.get("CYCLES_DEVICE", "").upper()
    if want == "CPU":
        return ""
    for kind in (want,) if want else GPU_BACKENDS:
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
        except Exception as e:
            print(kind, "setup failed:", e)
            continue
        gpus = [d for d in prefs.devices if d.type == kind]
        discrete = [d for d in gpus if "(TM) Graphics" not in d.name]
        for d in prefs.devices:
            d.use = d in (discrete or gpus)
            print("CYCLES DEVICE:", d.name, d.type, "use=", d.use)
        if gpus:
            return kind
    return ""
