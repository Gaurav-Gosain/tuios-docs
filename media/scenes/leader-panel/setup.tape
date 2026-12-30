# Two panes with short output. Not part of the shots.
WaitFor panes 1 10s
RenameWindow "docs"
Run "clear; cat README.md"
Sleep 400ms
Action split_vertical
Sleep 400ms
RenameWindow "shell"
Run "clear; ls"
Sleep 1500ms
