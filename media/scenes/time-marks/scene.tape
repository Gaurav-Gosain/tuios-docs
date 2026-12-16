# A shell with time marks on: two commands, a failed one, and an agent turn.
WaitFor panes 1 10s
RenameWindow "notes"
Run "./check.sh"
Sleep 3500ms
Run "./deploy.sh"
Sleep 1500ms
Run "claude"
Sleep 8000ms
Action screenshot_screen
Sleep 1500ms
