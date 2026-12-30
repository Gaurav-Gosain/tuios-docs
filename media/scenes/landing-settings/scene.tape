# Preview the card style on the Style tab.
WaitFor panes 1 10s
RenameWindow "docs"
Run "clear; cat README.md"
Sleep 400ms
Action split_vertical
Sleep 400ms
RenameWindow "shell"
Run "clear; ls"
Sleep 4500ms
Action open_settings
Sleep 800ms
Press "tab"
Sleep 1200ms
Action screenshot_screen
Sleep 1500ms
