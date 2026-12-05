"""Serve the Blender MCP socket from a windowless `blender -b` process.

The addon refuses to start its server in background mode:

    BlenderMCP: cannot start server in background mode (blender -b) - commands
    would never execute

It needs Blender's main thread, and in `-b` there is no timer loop to drive it.
So this launcher creates the server itself and pumps its command queue from the
loop below — that loop *is* the main thread, so every bpy call still happens
where it must.

Usage (the MCP wrapper scripts/with-blender.mjs does this for you):

    blender -b --factory-startup --python background-blender.py -- 9876 [file.blend]

The process runs until killed; it prints one line to stdout when the socket is
ready and nothing else, so it is safe to run with output redirected.
"""

import os
import socket
import sys
import time


def _argv_after_dashdash():
    if "--" not in sys.argv:
        return []
    return sys.argv[sys.argv.index("--") + 1:]


def main():
    import bpy

    args = _argv_after_dashdash()
    port = int(args[0]) if args else 9876
    host = "127.0.0.1"
    blend_file = args[1] if len(args) > 1 else None

    if blend_file and os.path.exists(blend_file):
        bpy.ops.wm.open_mainfile(filepath=blend_file)

    try:
        bpy.ops.preferences.addon_enable(module="blender_mcp")
    except Exception as exc:  # noqa: BLE001 - report and exit cleanly
        print(f"blender-mcp: cannot enable addon: {exc}", flush=True)
        raise SystemExit(1)

    import blender_mcp

    server_cls = getattr(blender_mcp, "BlenderMCPServer", None)
    if server_cls is None:
        print("blender-mcp: addon has no BlenderMCPServer; update mcp-for-blender", flush=True)
        raise SystemExit(1)
    if not hasattr(server_cls, "_drain_command_queue"):
        print("blender-mcp: addon has no _drain_command_queue; update mcp-for-blender", flush=True)
        raise SystemExit(1)

    server = server_cls(host=host, port=port)
    server.running = True
    server.socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.socket.bind((host, port))
    server.socket.listen(5)

    import threading

    server.server_thread = threading.Thread(target=server._server_loop, args=(server.socket,))
    server.server_thread.daemon = True
    server.server_thread.start()
    bpy.types.blendermcp_server = server

    print(f"blender-mcp: serving 127.0.0.1:{port} from background Blender (pid {os.getpid()})", flush=True)

    try:
        while True:
            server._drain_command_queue()
            time.sleep(0.05)
    except KeyboardInterrupt:
        pass
    finally:
        server.stop()


if __name__ == "__main__":
    main()
