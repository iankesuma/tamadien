import pathlib
base = pathlib.Path(r'C:\Users\lenovo\Projects\tamadien')

# workflow: drop the icon-path assertion (release APK renames res entries), use aapt2 badging
p = base / '.github/workflows/build-apk.yml'; s = p.read_text(encoding='utf-8')
s = s.replace("""              assert 'res/mipmap-xxxhdpi-v4/ic_launcher.png' in names or 'res/mipmap-xxxhdpi/ic_launcher.png' in names, 'launcher icon missing'
""", "")
s = s.replace("""          APKSIGNER=$(ls -d /usr/local/lib/android/sdk/build-tools/*/apksigner 2>/dev/null | tail -1)""",
"""          AAPT=$(ls -d /usr/local/lib/android/sdk/build-tools/*/aapt2 2>/dev/null | tail -1)
          for apk in out/*.apk; do
            echo "--- badging $apk"
            "$AAPT" dump badging "$apk" | grep -E "^package:|^application:|^launchable-activity:" | head -4 || true
          done
          APKSIGNER=$(ls -d /usr/local/lib/android/sdk/build-tools/*/apksigner 2>/dev/null | tail -1)""")
p.write_text(s, encoding='utf-8')

# css: slightly larger tap targets
p = base / 'client/src/theme.css'; s = p.read_text(encoding='utf-8')
s = s.replace(".btn.sm { min-height: 36px; padding: 6px 10px; font-size: 12.5px; border-radius: 10px; }",
              ".btn.sm { min-height: 40px; padding: 7px 11px; font-size: 12.5px; border-radius: 10px; }")
s = s.replace("""  padding: 5px 10px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--text);
}""", """  padding: 7px 11px;
  font-size: 11.5px;
  font-weight: 800;
  color: var(--text);
  min-height: 34px;
}""")
s = s.replace("""  padding: 7px 13px;
  font-weight: 800;
  font-size: 13px;
  white-space: nowrap;
  min-height: 38px;
}""", """  padding: 8px 13px;
  font-weight: 800;
  font-size: 13px;
  white-space: nowrap;
  min-height: 40px;
}""")
p.write_text(s, encoding='utf-8')
print('workflow + css patched')
