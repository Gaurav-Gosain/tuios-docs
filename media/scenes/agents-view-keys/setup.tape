# Four simulated agents with different states.
WaitFor panes 1 10s
RenameWindow "api"
Run "agent-demo working 'Build the API'"
Sleep 600ms
Action split_vertical
Sleep 400ms
RenameWindow "review"
Run "agent-demo working 'Review the store package'"
Sleep 400ms
Action split_horizontal
Sleep 400ms
RenameWindow "docs"
Run "agent-demo needs_input 'Update the README' approval"
Sleep 400ms
Focus "api"
Sleep 300ms
Action split_horizontal
Sleep 400ms
RenameWindow "web"
Run "agent-demo errored 'Fix the vet warnings'"
Sleep 4500ms
