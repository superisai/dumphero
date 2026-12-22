// Photo picker for the "Get your price fast" form (id="quick-form") on every page.
// Shrinks photos in the browser and hands them to the page's submit code through
// form.qkPhotos(); form.qkReady resolves once every chosen photo has been read.
(function () {
  var f = document.getElementById('quick-form'), input = document.getElementById('qk-photos');
  if (!f || !input) return;
  var es = (document.documentElement.lang || 'en').indexOf('es') === 0;
  var box = f.querySelector('.qk-thumbs'), msg = f.querySelector('.quick-msg');
  var MAX = 5, MAX_TOTAL = 3.3 * 1024 * 1024, photos = [];

  function say(t) { msg.className = 'quick-msg'; msg.textContent = t; }
  function size(d) { return d.length * 0.75; }
  function read(file) {
    return new Promise(function (ok) {
      var r = new FileReader();
      r.onload = function () { ok(r.result); };
      r.onerror = function () { ok(null); };
      r.readAsDataURL(file);
    });
  }
  function shrink(file) {
    return new Promise(function (ok) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok({ name: (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', type: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.75), show: true });
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        // HEIC on some computers: send the original if it is small enough.
        if (!/hei[cf]$/i.test(file.type || file.name || '') || file.size > 2.5 * 1024 * 1024) return ok(null);
        read(file).then(function (d) { ok(d && { name: file.name || 'photo.heic', type: (file.type || 'image/heic').toLowerCase(), data: d, show: false }); });
      };
      img.src = url;
    });
  }
  function draw() {
    box.textContent = '';
    photos.forEach(function (p, i) {
      var d = document.createElement('div'), b = document.createElement('button');
      if (p.show) { var im = document.createElement('img'); im.src = p.data; im.alt = (es ? 'Foto ' : 'Photo ') + (i + 1); d.appendChild(im); }
      else d.textContent = (es ? 'Foto ' : 'Photo ') + (i + 1);
      b.type = 'button'; b.textContent = '\u00d7';
      b.setAttribute('aria-label', (es ? 'Quitar foto ' : 'Remove photo ') + (i + 1));
      b.addEventListener('click', function () { photos.splice(i, 1); draw(); input.focus(); });
      d.appendChild(b); box.appendChild(d);
    });
  }
  f.qkPhotos = function () { return photos.map(function (p) { return { name: p.name, type: p.type, data: p.data }; }); };
  f.addEventListener('reset', function () { photos = []; draw(); });
  input.addEventListener('change', function () {
    var files = Array.prototype.slice.call(input.files || []);
    input.value = ''; say('');
    f.qkReady = Promise.resolve(f.qkReady).then(function () { return Promise.all(files.slice(0, MAX).map(shrink)); }).then(function (list) {
      var total = photos.reduce(function (s, p) { return s + size(p.data); }, 0), left = files.length;
      list.forEach(function (p) {
        if (!p || photos.length >= MAX || total + size(p.data) > MAX_TOTAL) return;
        photos.push(p); total += size(p.data); left--;
      });
      if (left > 0) say(es ? 'Algunas fotos no se pudieron agregar. El m\u00e1ximo es 5 fotos JPG o PNG.' : 'Some photos couldn\u2019t be added. You can send up to 5 JPG or PNG photos.');
      draw();
    });
  });
})();
