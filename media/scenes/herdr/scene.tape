# herdr's CLI, through the link TUIOS puts in every pane. The alias names
# that link.
Run "herdr pane list | jq -r '.result.panes[] | [.label, .agent, .agent_status] | @tsv'"
Sleep 4500ms
Action screenshot_screen
Sleep 1500ms
