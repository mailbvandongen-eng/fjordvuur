#!/bin/bash
# Knipt de gedownloade geluiden (Freesound, zie README) op maat naar assets/geluid (mp3, werkt op iPhone).
FF=/root/tools/ffmpeg-npm/node_modules/@ffmpeg-installer/linux-x64/ffmpeg
FS=/tmp/fjord-dl/fs; KN=/tmp/beleg-dl/kenney; UIT=$(dirname $0)/../assets/geluid
mkdir -p $UIT
knip() { # bron naam max_sec [start]
  $FF -v error -y ${4:+-ss $4} -i "$1" -af "silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:$3,afade=t=out:st=$(python3 -c "print($3*0.8)"):d=$(python3 -c "print($3*0.2)"),loudnorm=I=-16:TP=-1.5" -ac 1 -ar 44100 -b:a 96k "$UIT/$2.mp3"
}
lus() { # bron naam start duur volume
  $FF -v error -y -ss $3 -t $4 -i "$1" -af "afade=t=in:d=1.5,afade=t=out:st=$(python3 -c "print($4-1.5)"):d=1.5,loudnorm=I=$5" -ac 2 -ar 44100 -b:a 96k "$UIT/$2.mp3"
}
knip $FS/boog.mp3 boog 1.0
knip $FS/pijl.mp3 pijl 0.6
knip $FS/pijlhout.mp3 pijlhout 1.0
knip $FS/katapult.mp3 katapult 2.6
knip $FS/inslag.mp3 inslag 1.6
knip $FS/plons.mp3 plons 1.8
knip $FS/val.mp3 val 1.2
knip $FS/juich.mp3 juich 6
knip $FS/klang.mp3 klang 1.0
knip $FS/vuur.mp3 vuur 3
knip $FS/au1.mp3 au1 0.6
knip $FS/au2.mp3 au2 0.6
knip $FS/au3.mp3 au3 0.6
knip $FS/hoorn.mp3 hoorn 4
knip $FS/raaf.mp3 raaf 1.6 3.2
knip $FS/donder.mp3 donder 4.5
knip $FS/hamer.mp3 hamer 2.2
knip $FS/instort.mp3 instort 3.2 0.4
knip $FS/kreet.mp3 kreet 3.5
knip $FS/strijdkreet.mp3 strijdkreet 2.2
knip $FS/bijl.mp3 bijl 0.8
knip $FS/heel.mp3 heel 3
knip $FS/zwaard.mp3 zwaard 1.0
knip $FS/mist.mp3 mist 2.4
knip $FS/roei.mp3 roei 4 6
knip $KN/rpg-audio/Audio/handleCoins.ogg munten 1.2
knip $KN/rpg-audio/Audio/creak1.ogg kraak 1.2
knip $KN/impact-sounds/Audio/impactMining_000.ogg steen 0.8
knip $KN/rpg-audio/Audio/cloth1.ogg doek 0.6
# Sfeer: zee met meeuwen (zomer) en wind (winter), zacht in en uit zodat ze rond kunnen lopen
lus $FS/meeuwen.mp3 zee 40 46 -22
lus $FS/winter.mp3 winter 20 40 -24
ls -la $UIT | awk '{print $5, $9}'
# 1.4.0: paniek en brand (bron: /tmp/fjord-dl/fs2)
FS2=/tmp/fjord-dl/fs2
knip $FS2/paniek.mp3 paniek 5
knip $FS2/gil1.mp3 gil1 2.5
knip $FS2/gil2.mp3 gil2 2.5
knip $FS2/menigte.mp3 menigte 6 4
lus $FS2/brand.mp3 brand 5 12 -20
