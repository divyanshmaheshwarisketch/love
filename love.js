
fetch('love.json')
  .then(function (r) {
    if (!r.ok) throw new Error('Could not load love.json');
    return r.json();
  })
  .then(init)
  .catch(function () {
    document.getElementById('intro').textContent =
      'Could not load love.json. Open this with VS Code Live Server or upload it to a website.';
  });

function init(C) {
  var $ = function (id) {
    return document.getElementById(id);
  };

  var sky = $('sky');
  var spawner = null;
  var score = 0;
  var qi = 0;
  var herName = '';

  function fill(s) {
    return String(s).replace(/\{name\}/g, herName);
  }

  $('intro').textContent = C.intro;
  $('ct').textContent = C.catchTitle;
  $('yes').textContent = C.proposal.yes;
  $('no').textContent = C.proposal.noTexts[0];
  $('sig').textContent = '— ' + C.yourName;

  /* =========================
     LOCAL AUDIO MUSIC
     ========================= */

  var audioFile =
    (C.music && C.music.audioFile) || 'music.mp3';

  var audio = new Audio(audioFile);

  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = Math.min(
    1,
    Math.max(
      0,
      Number(C.music && C.music.volume != null
        ? C.music.volume
        : 100) / 100
    )
  );

  var musicStarted = false;

  function startMusic() {
    if (musicStarted) return;

    audio.play()
      .then(function () {
        musicStarted = true;
        $('music').textContent = '🔊';
      })
      .catch(function (error) {
        console.log('Music playback blocked:', error);
        $('music').textContent = '▶️';
      });
  }

  // Start music on the first visitor interaction.
  // No need to enter a name first.
  document.addEventListener(
    'pointerdown',
    startMusic,
    {
      once: true,
      capture: true
    }
  );

  document.addEventListener(
    'keydown',
    startMusic,
    { once: true }
  );

  // Music button: Play / Pause
  $('music').hidden = false;
  $('music').textContent = '▶️';

  $('music').addEventListener('click', function (e) {
    e.stopPropagation();

    if (!musicStarted) {
      startMusic();
      return;
    }

    if (audio.paused) {
      audio.play()
        .then(function () {
          $('music').textContent = '🔊';
        });
    } else {
      audio.pause();
      $('music').textContent = '▶️';
    }
  });

  audio.addEventListener('error', function () {
    console.error('Could not load audio file:', audioFile);
    $('music').textContent = '⚠️';
  });

  /* =========================
     SCREEN NAVIGATION
     ========================= */

  function show(id) {
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.remove('on');
    });

    $(id).classList.add('on');
  }

  /* =========================
     HEART ANIMATION
     ========================= */

  function heart(o) {
    var h = document.createElement('div');

    h.className = 'h' +
      (o.up ? ' up' : '') +
      (o.live ? ' live' : '');

    h.textContent = o.emoji;
    h.style.left = (Math.random() * 90) + 'vw';
    h.style.fontSize = (o.size || 40) + 'px';
    h.style.animationDuration = o.dur + 's';

    h.addEventListener('animationend', function () {
      h.remove();
    });

    sky.appendChild(h);
    return h;
  }

  /* =========================
     STAGE 0: NAME ENTRY
     ========================= */

  function begin() {
    var input = $('nameInput');
    var typed = input.value.trim();

    if (!typed) {
      input.placeholder = 'Pehle naam likho 🙂';
      input.focus();
      return;
    }

    herName = typed;

    $('hi').textContent = 'Hi ' + typed + ' 💌';

    $('pt').textContent =
      typed + ', ' +
      C.proposal.title.charAt(0).toLowerCase() +
      C.proposal.title.slice(1);

    $('ps').textContent = fill(C.proposal.sub);

    startCatch();
  }

  $('start').addEventListener('click', begin);

  $('nameInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') begin();
  });

  /* =========================
     STAGE 1: CATCH HEARTS
     ========================= */

  function startCatch() {
    show('s1');

    score = 0;
    $('bar').style.width = '0';
    $('count').textContent = '0 / ' + C.heartsToWin;

    var set = ['❤️', '💖', '💗', '💘', '💕'];

    if (spawner) clearInterval(spawner);

    spawner = setInterval(function () {
      var h = heart({
        emoji: set[Math.floor(Math.random() * set.length)],
        live: true,
        dur: 3.5 + Math.random() * 2.5,
        size: 36 + Math.random() * 16
      });

      h.addEventListener('pointerdown', function () {
        if (h.classList.contains('pop')) return;

        h.classList.add('pop');

        setTimeout(function () {
          h.remove();
        }, 220);

        score++;

        $('bar').style.width =
          Math.min(100, score / C.heartsToWin * 100) + '%';

        $('count').textContent =
          Math.min(score, C.heartsToWin) +
          ' / ' + C.heartsToWin;

        if (score >= C.heartsToWin) {
          clearInterval(spawner);
          spawner = null;
          setTimeout(startQuiz, 500);
        }
      });
    }, 650);
  }

  /* =========================
     STAGE 2: QUIZ
     ========================= */

  function startQuiz() {
    qi = 0;
    showQ();
    show('s2');
  }

  function showQ() {
    var item = C.quiz[qi];

    $('q').textContent = fill(item.q);
    $('reply').textContent = '';
    $('next').style.display = 'none';

    var box = $('opts');
    box.innerHTML = '';

    item.options.forEach(function (optionText) {
      var b = document.createElement('button');

      b.textContent = fill(optionText);

      b.addEventListener('click', function () {
        box.querySelectorAll('button').forEach(function (x) {
          x.disabled = true;
        });

        $('reply').textContent = fill(item.reply);

        $('next').textContent =
          qi === C.quiz.length - 1 ? 'Continue' : 'Next';

        $('next').style.display = 'inline-block';
      });

      box.appendChild(b);
    });
  }

  $('next').addEventListener('click', function () {
    qi++;

    if (qi < C.quiz.length) {
      showQ();
    } else {
      show('s3');
    }
  });

  /* =========================
     STAGE 3: PROPOSAL
     ========================= */

  var dodges = 0;
  var yesScale = 1;
  var no = $('no');
  var yes = $('yes');

  function dodge(e) {
    if (e) e.preventDefault();

    dodges++;

    no.textContent =
      C.proposal.noTexts[
        Math.min(dodges, C.proposal.noTexts.length - 1)
      ];

    yesScale = Math.min(1.8, yesScale + 0.12);
    yes.style.transform = 'scale(' + yesScale + ')';

    no.style.position = 'fixed';

    var w = no.offsetWidth;
    var hgt = no.offsetHeight;

    no.style.left =
      Math.random() * (window.innerWidth - w - 20) + 10 + 'px';

    no.style.top =
      Math.random() * (window.innerHeight - hgt - 20) + 10 + 'px';

    no.style.zIndex = 5;
  }

  no.addEventListener('mouseenter', dodge);
  no.addEventListener('pointerdown', dodge);

  no.addEventListener('click', function (e) {
    e.preventDefault();
  });

  /* =========================
     STAGE 4: FINALE
     ========================= */

  function finale() {
    var F = C.final;
    var faces = ['😊', '🥰', '😳', '🥹'];
    var fi = 0;

    $('blush').textContent = faces[0];

    setInterval(function () {
      fi = (fi + 1) % faces.length;
      $('blush').textContent = faces[fi];
    }, 1400);

    $('yt').textContent = fill(F.title);

    var box = $('lines');
    box.innerHTML = '';

    F.lines.forEach(function (t, i) {
      var p = document.createElement('p');

      p.className = 'line';
      p.textContent = fill(t);

      box.appendChild(p);

      setTimeout(function () {
        p.classList.add('in');
      }, 600 + i * 1800);
    });

    var after = 600 + F.lines.length * 1800;

    setTimeout(function () {
      $('ctitle').textContent = fill(F.couponsTitle);
      $('ctitle').classList.add('in');

      var cbox = $('coupons');
      cbox.innerHTML = '';

      var claimed = 0;

      F.coupons.forEach(function (c) {
        var b = document.createElement('button');

        b.className = 'coupon';
        b.textContent = fill(c.front);

        b.addEventListener('click', function () {
          if (b.classList.contains('claimed')) return;

          b.classList.add('claimed');
          b.textContent = fill(c.back);

          claimed++;

          for (var k = 0; k < 8; k++) {
            heart({
              emoji: '💖',
              up: true,
              dur: 2.5 + Math.random() * 2,
              size: 24 + Math.random() * 20
            });
          }

          if (claimed === F.coupons.length) {
            setTimeout(function () {
              $('end').textContent = fill(F.ending);
              $('end').classList.add('in');
              $('sig').classList.add('in');
            }, 600);
          }
        });

        cbox.appendChild(b);
      });

      cbox.classList.add('in');
    }, after);
  }

  yes.addEventListener('click', function () {
    show('s4');
    finale();

    var party = ['💖', '🎉', '💕', '✨', '🌹', '💘'];

    for (var i = 0; i < 70; i++) {
      (function (i) {
        setTimeout(function () {
          heart({
            emoji: party[i % party.length],
            up: true,
            dur: 3 + Math.random() * 3,
            size: 28 + Math.random() * 24
          });
        }, i * 60);
      })(i);
    }
  });
}
