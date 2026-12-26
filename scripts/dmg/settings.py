# The window of the disk image for dmgbuild (see make-dmg.sh): the app, an arrow to the Applications folder and
# the help for the first start. The places belong to the ones in background.html.
import os

app = defines["app"]  # noqa: F821 (given by dmgbuild)
here = defines["here"]  # noqa: F821
name = os.path.basename(app)
# shortcut: the help and the text about it are always there, remove both when the releases are signed by Apple
HELP = "Hilfe - Help.html"

format = "UDZO"
filesystem = "HFS+"
files = [app, (os.path.join(here, "help.html"), HELP)]
symlinks = {"Applications": "/Applications"}
# not the one of the app: that adds data of Finder to it, which breaks its signature
hide_extensions = [HELP]
icon = os.path.join(here, "..", "..", "icon.icns")

background = os.path.join(here, "background.png")
# The second pair is the size with the title bar. 60 of the height are for the path bar and the status bar, which
# Finder shows here too if the user has turned them on. The picture is bigger than the window, so nothing is white
# next to it if the user makes it bigger.
window_rect = ((240, 100), (660, 612))
default_view = "icon-view"
show_toolbar = False
show_sidebar = False
show_status_bar = False
show_pathbar = False
show_tab_view = False
arrange_by = None
icon_size = 112
text_size = 13
icon_locations = {name: (165, 184), "Applications": (495, 184), HELP: (112, 382)}


def create_hook(mount_point, options):
    """Makes the Mac open the window of the image when it is mounted, with the size from above.

    Without it the image can end up in a normal Finder window. This is what `bless --openfolder` did, which
    refuses to work on Apple Silicon: the third number of the Finder info of the volume is the folder to open.
    """
    import ctypes
    import struct

    libc = ctypes.CDLL(None, use_errno=True)
    # ATTR_BIT_MAP_COUNT, ATTR_CMN_FNDRINFO and ATTR_VOL_INFO of <sys/attr.h>
    attributes = struct.pack("HHIIIII", 5, 0, 0x4000, 0x80000000, 0, 0, 0)
    path = mount_point.encode()

    def check(result):
        if result != 0:
            raise OSError(ctypes.get_errno(), "The window of the image could not be set")

    # the answer starts with its length
    answer = ctypes.create_string_buffer(36)
    check(libc.getattrlist(path, attributes, answer, ctypes.c_size_t(36), ctypes.c_ulong(0)))
    info = list(struct.unpack(">8I", answer.raw[4:]))
    info[2] = os.stat(mount_point).st_ino
    check(libc.setattrlist(path, attributes, struct.pack(">8I", *info), ctypes.c_size_t(32), ctypes.c_ulong(0)))
