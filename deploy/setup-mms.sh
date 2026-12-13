#!/bin/zsh
# Install the Thai model and Linux native runtime on the dedicated key8 volume.
set -eu
set -o pipefail
cd "$(dirname "$0")/.."
H=68.183.179.98
test -s mms/model/model.onnx
test -s mms/model/tokens.txt
ssh -o BatchMode=yes -o ConnectTimeout=10 $H 'mountpoint -q /mnt/key8 && mkdir -p /opt/kang-video/mms/model'
rsync -av --partial -e 'ssh -o BatchMode=yes' mms/model/ $H:/opt/kang-video/mms/model/
ssh -o BatchMode=yes $H 'bash -se' <<'REMOTE'
cd /opt/kang-video
# Use the production image so npm selects Linux packages and the same Node ABI.
docker run --rm --memory=400m --cpus=1 --entrypoint sh \
  -v /opt/kang-video/mms:/mms -w /mms kang-video:prod -ec '
    npm install --prefix /mms --omit=dev --no-audit --no-fund sherpa-onnx-node@2.0.1
    node -e '\''const fs=require("fs"); const sherpa=require("/mms/node_modules/sherpa-onnx-node"); const tts=new sherpa.OfflineTts({model:{vits:{model:"/mms/model/model.onnx",tokens:"/mms/model/tokens.txt"},numThreads:1,provider:"cpu",debug:0},maxNumSentences:1}); const audio=tts.generate({text:"สวัสดีครับ",sid:0,speed:1}); if(!audio.samples.length) throw Error("MMS generated no audio"); sherpa.writeWave("/mms/verification.wav",audio); console.log("MMS Thai synthesis passed",audio.samples.length/audio.sampleRate,"seconds");'\''
  '
REMOTE
echo "MMS installed and tested. Run: zsh deploy/update.sh"
