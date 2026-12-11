import pathlib
p = pathlib.Path(r'C:\Users\lenovo\Projects\tamadien\client\src\pixel.ts')
s = p.read_text(encoding='utf-8')
start = s.index('function bodySerpent(')
end = s.index('function bodyInsect(')
new_fn = '''function bodySerpent(g: G, ch: Character, phase: Phase) {
  const body = ch.color, dk = shade(ch.color, -32), belly = shade(ch.color, 44), spot = shade(ch.color, -55);
  const baby = phase === 'Bayi';
  const adult = phase === 'Dewasa';
  // coiled base
  rect(g, 3, 18, 17, 3, dk);
  rect(g, 4, 17, 15, 2, body);
  rect(g, 6, 15, 11, 2, body);
  rect(g, 7, 16, 8, 1, belly);
  // rising neck
  rect(g, 9, 11, 4, 5, body);
  rect(g, 10, 12, 1, 3, belly);
  // hood + head
  const hx = 7, hy = baby ? 6 : 4, hw = adult ? 10 : 9, hh = 7;
  rect(g, hx, hy, hw, hh, body);
  rect(g, hx + 1, hy - 1, hw - 2, 1, dk);
  rect(g, hx + 2, hy + 2, hw - 4, hh - 3, shade(ch.color, 12));
  // eyes
  rect(g, hx + 2, hy + 2, 1, 2, EYE);
  rect(g, hx + hw - 3, hy + 2, 1, 2, EYE);
  // forked tongue
  rect(g, hx + hw, hy + 4, 2, 1, '#d94a4a');
  rect(g, hx + hw + 2, hy + 3, 1, 1, '#d94a4a');
  rect(g, hx + hw + 2, hy + 5, 1, 1, '#d94a4a');
  // pattern
  if (ch.pattern === 'scale') {
    for (let yy = hy + 1; yy < hy + hh - 1; yy += 2) rect(g, hx + 3, yy, hw - 6, 1, spot);
    for (let xx = 6; xx < 19; xx += 3) rect(g, xx, 17, 1, 1, spot);
  } else if (ch.pattern === 'stripe') {
    rect(g, hx + 4, hy + 1, 1, hh - 2, spot);
    rect(g, hx + 6, hy + 1, 1, hh - 2, spot);
  }
  void phase;
  return { hx, hy, hw, hh };
}

'''
s = s[:start] + new_fn + s[end:]
p.write_text(s, encoding='utf-8')
print('serpent redrawn')
