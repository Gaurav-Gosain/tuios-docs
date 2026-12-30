# Two panes with short output. Not part of the shot.
WaitFor panes 1 10s
RenameWindow "api"
Run "clear; cat README.md"
Sleep 400ms
Action split_vertical
Sleep 400ms
RenameWindow "shell"
Run "clear; ls"
Sleep 4500ms
