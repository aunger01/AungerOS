// Aunger OS · 小工具：计算器（macOS 风格）
// 纯本地运算，无依赖；窗口用 XZWM 管理，按需加载（启动台点开才拉这个文件）。
(function () {
  if (window.XZCalc) return;

  var KEYS = [
    ['del', '⌫', 'num key-del', '删除'], ['ac', 'AC', 'fn', '清除'], ['pct', '%', 'fn', '百分比'], ['/', '÷', 'op', '除'],
    ['7', '7', 'num', ''], ['8', '8', 'num', ''], ['9', '9', 'num', ''], ['*', '×', 'op', '乘'],
    ['4', '4', 'num', ''], ['5', '5', 'num', ''], ['6', '6', 'num', ''], ['-', '−', 'op', '减'],
    ['1', '1', 'num', ''], ['2', '2', 'num', ''], ['3', '3', 'num', ''], ['+', '+', 'op', '加'],
    ['neg', '+/−', 'num key-neg', '正负号'], ['0', '0', 'num', ''], ['.', '.', 'num', '小数点'], ['=', '=', 'op', '等于']
  ];

  function keyHtml(k) {
    var label = k[3] || k[1];
    return '<button type="button" class="ck ' + k[2] + '" data-k="' + k[0] + '" aria-label="' + label + '">' + k[1] + '</button>';
  }

  function html() {
    return '<div class="calc-app" tabindex="-1">' +
      '<div class="calc-screen" id="calc-screen" aria-live="polite" aria-atomic="true">0</div>' +
      '<div class="calc-keys">' + KEYS.map(keyHtml).join('') + '</div>' +
      '</div>';
  }

  function fmt(n) {
    if (!isFinite(n)) return null;
    if (n === 0) return '0';
    var abs = Math.abs(n);
    if (abs >= 1e12 || abs < 1e-9) {
      return n.toExponential(6).replace(/\.?0+e/, 'e').replace('e+', 'e');
    }
    return String(parseFloat(n.toPrecision(12)));
  }

  function compute(a, b, op) {
    if (op === '+') return a + b;
    if (op === '-') return a - b;
    if (op === '*') return a * b;
    if (op === '/') { if (b === 0) return null; return a / b; }
    return null;
  }

  function wireCalc(el) {
    var app = el.querySelector('.calc-app');
    var screen = el.querySelector('#calc-screen');
    var keysEl = el.querySelector('.calc-keys');
    var cur = '0', acc = null, op = null, fresh = true, err = false;
    var lastOp = null, lastOperand = null;

    function paint() {
      screen.textContent = cur;
      screen.classList.toggle('small', cur.length > 8 && cur.length <= 11);
      screen.classList.toggle('tiny', cur.length > 11);
      [].forEach.call(keysEl.querySelectorAll('.ck.op'), function (b) {
        b.classList.toggle('on', !!op && b.getAttribute('data-k') === op);
      });
    }

    function fail() {
      err = true; cur = '错误'; acc = null; op = null; fresh = true; lastOp = null; lastOperand = null;
    }

    function press(k) {
      if (err && k !== 'ac') return;
      if (k >= '0' && k <= '9' && k.length === 1) {
        if (fresh) { cur = k; fresh = false; }
        else if (cur.replace(/[-.]/g, '').length < 12) cur = cur === '0' ? k : cur + k;
      } else if (k === '.') {
        if (fresh) { cur = '0.'; fresh = false; }
        else if (cur.indexOf('.') < 0) cur += '.';
      } else if (k === 'ac') {
        cur = '0'; acc = null; op = null; fresh = true; err = false; lastOp = null; lastOperand = null;
      } else if (k === 'del') {
        backspace(); return;
      } else if (k === 'neg') {
        if (cur === '0' || cur === '错误') { /* 无符号可翻 */ }
        else cur = cur.charAt(0) === '-' ? cur.slice(1) : '-' + cur;
      } else if (k === 'pct') {
        if (cur === '错误') return;
        var p = fmt(Number(cur) / 100);
        if (p === null) { fail(); } else { cur = p; fresh = true; }
      } else if (k === '+' || k === '-' || k === '*' || k === '/') {
        if (op && !fresh) {
          var r = compute(acc, Number(cur), op);
          if (r === null || fmt(r) === null) { fail(); paint(); return; }
          acc = r; cur = fmt(r);
        } else {
          acc = Number(cur);
        }
        op = k; fresh = true; lastOp = null; lastOperand = null;
      } else if (k === '=') {
        var a, b, o;
        if (op) {
          o = op; a = acc; b = Number(cur);
          lastOp = o; lastOperand = b; op = null;
        } else if (lastOp) {
          o = lastOp; a = Number(cur); b = lastOperand;
        } else {
          return;
        }
        var res = compute(a, b, o);
        if (res === null || fmt(res) === null) { fail(); paint(); return; }
        acc = null; cur = fmt(res); fresh = true;
      } else {
        return;
      }
      paint();
    }

    function backspace() {
      if (err || fresh) return;
      cur = cur.slice(0, -1);
      if (cur === '' || cur === '-') { cur = '0'; fresh = true; }
      paint();
    }

    keysEl.addEventListener('click', function (e) {
      var b = e.target.closest('.ck');
      if (b) press(b.getAttribute('data-k'));
    });

    el.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var k = e.key;
      if (/^[0-9]$/.test(k) || k === '.' || k === '+' || k === '-' || k === '*' || k === '/') {
        e.preventDefault(); press(k); return;
      }
      if (k === '%') { e.preventDefault(); press('pct'); return; }
      if (k === 'x' || k === 'X') { e.preventDefault(); press('*'); return; }
      if (k === 'Enter' || k === '=') { e.preventDefault(); press('='); return; }
      if (k === 'Backspace') { e.preventDefault(); backspace(); return; }
      if (k === 'Escape' || k === 'Delete') { e.preventDefault(); press('ac'); return; }
      if (k === 'c' || k === 'C') { e.preventDefault(); press('ac'); }
    });

    // 点窗口任意处把焦点收回计算器，键盘继续可用
    el.addEventListener('pointerdown', function () {
      if (!el.contains(document.activeElement) || document.activeElement === document.body) {
        setTimeout(function () { app.focus(); }, 0);
      }
    });

    paint();
    el.__focusCalc = function () { try { app.focus({ preventScroll: true }); } catch (e) { app.focus(); } };
  }

  function openCalc() {
    if (!window.XZWM) return null;
    var el = window.XZWM.open('calc', '计算器', html(), { klass: 'app-calc', width: 292, height: 468 });
    if (!el) return null;
    if (!el.__calcWired) { el.__calcWired = true; wireCalc(el); }
    setTimeout(function () { if (el.__focusCalc) el.__focusCalc(); }, 60);
    return el;
  }

  window.XZCalc = { open: openCalc };
})();
