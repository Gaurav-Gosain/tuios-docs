# Review the staged changes in the sample API.
WaitFor panes 1 10s
RenameWindow "api"
Run "clear; git --no-pager diff --cached --stat"
Sleep 4500ms
Press "ctrl+b v"
Sleep 1500ms
Action screenshot_screen
Sleep 1500ms
