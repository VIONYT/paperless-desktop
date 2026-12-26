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
# the second pair is the size with the title bar. It is a bit higher than needed, otherwise there is a scroll bar;
# the picture is higher than the window, so nothing white is below it.
window_rect = ((240, 120), (660, 552))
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
