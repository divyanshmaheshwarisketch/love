
fetch('love.json')
  .then(function (r) { return r.json(); })
  .then(init)
  .catch(function () {
    document.getElementById('intro').textContent =
      'Could not load love.json. Open this with VS Code Live Server or upload it to a website.';
  });

function init(C) {
  var $ = function (id) { return document.getElementById(id); };
  var sky = $('sky'), spawner = null, score = 0, qi = 0;
  var herName = '';

  function fill(s) {
    return String(s).replace(/\{name\}/g, herName);
  }

  $('intro').textContent = C.intro;
  $('ct').textContent = C.catchTitle;
  $('yes').textContent = C.proposal.yes;
  $('no').textContent = C.proposal.noTexts[0];
  $('sig').textContent = '— ' + C.yourName;

  /* Background music */
  var player = null;
  var musicReady = false;
  var musicStarted = false;
  var userInteracted = false;

  function playMusic() {
    if (player && musicReady) {
      player.setVolume(Number(C.music.volume) || 100);

      if (!musicStarted) {
        player.seekTo(Number(C.music.start) || 10, true);
        musicStarted = true;
      }

      player.playVideo();
    }
  }

  function setupMusic() {
    var M = C.music;

    if (!M || !M.youtubeId) return;

    // Create YouTube player
    var holder = document.createElement('div');

    holder.style.cssText =
      'position:fixed;bottom:15px;right:15px;' +
      'width:200px;height:200px;z-index:9999;' +
      'background:#000;border-radius:12px;overflow:hidden;';

    var inner = document.createElement('div');
    inner.id = 'ytPlayer';

    holder.appendChild(inner);
    document.body.appendChild(holder);

    $('music').hidden = false;
    $('music').textContent = '▶️';

    window.onYouTubeIframeAPIReady = function () {
      player = new YT.Player('ytPlayer', {
        width: '200',
        height: '200',
        videoId: M.youtubeId,

        playerVars: {
          controls: 1,
          playsinline: 1,
          start: Number(M.start) || 10,
          loop: 1,
          playlist: M.youtubeId
        },

        events: {
          onReady: function (event) {
            player = event.target;
            musicReady = true;

            player.setVolume(Number(M.volume) || 100);

            $('music').textContent = '▶️';

            // If visitor already interacted, try playing
            if (userInteracted) {
              playMusic();
            }

            console.log('YouTube player ready');
          },

          onStateChange: function (event) {
            $('music').textContent =
              event.data === 1 ? '🔊' : '▶️';
          },

          onAutoplayBlocked: function () {
            $('music').textContent = '▶️';
            console.log('Autoplay blocked. Click music button.');
          },

          onError: function (event) {
            console.error('YouTube error:', event.data);
            $('music').textContent = '⚠️';
          }
        }
      });
    };

    // Load YouTube API
    if (!window.YT) {
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';

      tag.onerror = function () {
        console.error('YouTube API failed to load');
      };

      document.head.appendChild(tag);
    }

    // Start music on first visitor interaction
    document.addEventListener('click', function () {
      userInteracted = true;
      playMusic();
    }, { once: true });

    // Music button
    $('music').addEventListener('click', function (e) {
      e.stopPropagation();

      if (!player || !musicReady) {
        userInteracted = true;
        return;
      }

      if (player.getPlayerState() === 1) {
        player.pauseVideo();
      } else {
        userInteracted = true;
        playMusic();
      }
    });
  }

  setupMusic();

  function show(id) {
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.remove('on');
    });

    $(id).classList.add('on');
  }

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

  /* Stage 0: Name entry */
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

  /* Stage 1: Catch hearts */
  function startCatch() {
    show('s1');

    score = 0;
    $('bar').style.width = '0';
    $('count').textContent = '0 / ' + C.heartsToWin;

    var set = ['❤️', '💖', '💗', '💘', '💕'];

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
          setTimeout(startQuiz, 500);
        }
      });
    }, 650);
  }

  /* Stage 2: Quiz */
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

    item.options.forEach(function (text) {
      var b = document.createElement('button');

      b.textContent = fill(text);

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

  /* Stage 3: Proposal */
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

  /* Stage 4: Finale */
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
