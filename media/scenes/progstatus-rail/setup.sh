#!/usr/bin/env bash
source "$MEDIA/lib/project.sh"
# report sends a status report and stays in the foreground, as a real
# program does: tuios drops a working or blocked report when the process
# group that sent it ends.
mkdir -p bin
cat >bin/report <<'SCRIPT'
#!/usr/bin/env bash
tuios status "$@"
exec sleep 600
SCRIPT
chmod +x bin/report
# Three programs that report their own state, as a real build, deploy and
# test run do.
cat >build.sh <<'SCRIPT'
#!/usr/bin/env bash
echo 'Compiling 214 of 530 files'
exec report working --app build --msg 'Compiling 214 of 530 files' --progress 40
SCRIPT
cat >deploy.sh <<'SCRIPT'
#!/usr/bin/env bash
echo 'Deploy to production? Approve it in tuios.'
exec report blocked --kind permission --app deploy --msg 'Approve deploy to production?'
SCRIPT
cat >test.sh <<'SCRIPT'
#!/usr/bin/env bash
echo 'ok  412 passed'
exec report done --app go-test --msg '412 passed'
SCRIPT
chmod +x build.sh deploy.sh test.sh
