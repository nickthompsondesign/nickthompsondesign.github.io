#!/bin/bash
# Builds Pinpoint.apk. Usage: ./build.sh <game folder> <versionCode>. Needs aapt, apksigner, zipalign, dalvik-exchange, libandroid-23-java and a JDK (all in Ubuntu).
set -e; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar
rm -rf assets out; mkdir -p out/classes; cp -r "$1" assets; rm -f assets/sw.js; python3 stamp.py assets
sed -i "s/android:versionCode=\"[0-9]*\" android:versionName=\"[^\"]*\"/android:versionCode=\"$2\" android:versionName=\"1.$2\"/" AndroidManifest.xml
aapt package -f -m -J out -S res -M AndroidManifest.xml -I $J
javac -nowarn --release 8 -cp $J -d out/classes out/uk/co/nickthompsondesign/pinpoint/R.java src/uk/co/nickthompsondesign/pinpoint/*.java 2>&1 | grep -v "warning\|^Note" || true
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/classes
aapt package -f -S res -A assets -M AndroidManifest.xml -I $J -F out/raw.apk; (cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f 4 out/raw.apk out/aligned.apk
[ -f pinpoint.keystore ] || { head -c 24 /dev/urandom | base64 | tr -d '/+=' > keystore-password.txt; keytool -genkeypair -keystore pinpoint.keystore -storepass:file keystore-password.txt -alias pinpoint -keyalg RSA -keysize 3072 -validity 12000 -dname "CN=Nick Thompson Design" 2>/dev/null; }
apksigner sign --ks pinpoint.keystore --ks-pass file:keystore-password.txt --out Pinpoint.apk out/aligned.apk; rm -f Pinpoint.apk.idsig
