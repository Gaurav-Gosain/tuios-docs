# Program status: three panes, each with a program that reports its state.
# Each script (setup.sh) runs report, which runs tuios status, which writes OSC 7501 with
# tuios.dev/progstatus, then stays running, so its report stays.
WaitFor panes 1 10s
RenameWindow "build"
Run "./build.sh"
Sleep 400ms
Action split_vertical
Sleep 400ms
RenameWindow "deploy"
Run "./deploy.sh"
Sleep 400ms
Action split_horizontal
Sleep 400ms
RenameWindow "tests"
Run "./test.sh"
Sleep 4500ms
Action screenshot_screen
Sleep 1500ms
