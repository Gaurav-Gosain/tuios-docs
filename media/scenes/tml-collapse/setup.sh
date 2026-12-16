#!/usr/bin/env bash
source "$MEDIA/lib/project.sh"
# A status row. The texts with collapse go first when the row is narrow.
cat >status.tml <<'EOF'
<tml version="1">
  <row gap="2">
    <badge role="info">deploy</badge>
    <text id="branch">main</text>
    <text id="commit" role="mute" collapse="2">a41c9e2</text>
    <text id="tests" collapse="3">412 tests passed</text>
    <text id="age" role="mute" collapse="1">updated 2m ago</text>
    <spacer/>
    <text id="state" role="success">ready</text>
  </row>
</tml>
EOF
