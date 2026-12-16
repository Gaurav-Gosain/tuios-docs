# One status row drawn at three widths, then its layout at the narrowest.
WaitFor panes 1 10s
RenameWindow "status"
Run "tuios tml render status.tml --ansi --width 72"
Sleep 800ms
Run "tuios tml render status.tml --ansi --width 46"
Sleep 800ms
Run "tuios tml render status.tml --ansi --width 30"
Sleep 800ms
Run "tuios tml validate status.tml --layout 30x1"
Sleep 1500ms
Action screenshot_screen
Sleep 1500ms
