// All five stages in a chapter share one arena and its guardian.
const worlds = [
  { id: 'grove', name: 'Rừng hoa', boss: 'Nữ vương gai', escort: 'slime',
    sky: '#092c31', rim: '#abff87', light: '#ffeab0', glow: '#ff8b5e', grass: '#baff78' },
  { id: 'lava', name: 'Miệng núi lửa', boss: 'Cự thần dung nham', escort: 'golem',
    sky: '#391427', rim: '#ff9143', light: '#ffba92', glow: '#ff490e', grass: '#ff763e' },
  { id: 'ice', name: 'Hồ băng', boss: 'Phượng hoàng băng', escort: 'bat',
    sky: '#132d56', rim: '#85ffff', light: '#c9eeff', glow: '#46deff', grass: '#d7fbff' },
  { id: 'crystal', name: 'Đền pha lê', boss: 'Bạo chúa một mắt', escort: 'bat',
    sky: '#0b1020', rim: '#60ebff', light: '#fff0de', glow: '#455aff', grass: '#ffffff' },
];

export function worldAt(stage) {
  return worlds[Math.floor(stage / 5) % worlds.length];
}

// A volley is one attack, even if it fires over several frames (ice spiral).
export function bossTurn(s, e, dt, spawn, audio) {
  const world = worldAt(s.stage);
  e.atk -= dt;
  e.sum -= dt;
  if (e.sum <= 0) {
    e.sum = 7;
    const count = world.escort === 'golem' ? 1 : 4;
    for (let i=0; i<count; i++) {
      const a = i*Math.PI/2 + e.t;
      spawn(world.escort, e.x+Math.sin(a)*2, e.z+Math.cos(a)*2);
    }
  }
  if (e.atk > 0) return;
  const shot = (angle, speed) => s.eb.push({
    x:e.x, z:e.z, vx:Math.sin(angle)*speed, vz:Math.cos(angle)*speed, life:5, dmg:14, kind:world.id,
  });
  const circle = (count, angle, speed) => {
    for (let i=0; i<count; i++) shot(angle + Math.PI*2*i/count, speed);
  };
  if (!e.volley) audio.play('boom');
  const cycle = Math.floor(s.stage / (5 * worlds.length));
  switch (world.id) {
    case 'grove': {
      // Aimed thorns, then a second fan offset into the gaps.
      const n = 3 + Math.min(2,cycle);
      for (let i=-n; i<=n; i++) shot(e.face+(i+(e.volley ? .5 : 0))*.24, e.volley ? 7 : 8);
      e.volley = e.volley ? 0 : 1;
      e.atk = e.volley ? .48 : 2.1;
      break;
    }
    case 'lava': {
      // Mark the ground first. Moving away always dodges the eruption.
      e.atk = 2.5;
      const a = e.face + Math.PI/2;
      for (const offset of [-5,0,5]) {
        const x = s.p.x + Math.sin(a)*offset, z = s.p.z + Math.cos(a)*offset;
        s.eruptions.push({x,z,r:2.15,delay:1.25});
      }
      circle(8+Math.min(4,cycle*2), e.t, 5.5);
      break;
    }
    case 'ice':
      e.volley = (e.volley || 0) + 1;
      circle(4, e.volley*.29 + e.t*.12, 6.4);
      if (e.volley === 6) e.volley = 0;
      e.atk = e.volley ? .22 : 2.4;
      break;
    case 'crystal':
      circle(Math.min(28,10+2*s.bossN), Math.random()*Math.PI*2, 6.5);
      e.atk = 2.6;
      break;
  }
  if (cycle && !e.volley) shot(e.face, 9);
  // Each later guardian attacks a little faster.
  e.atk /= 1 + .15 * (s.bossN - 1);
}
