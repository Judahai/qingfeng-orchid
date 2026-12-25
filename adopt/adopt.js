// 母親節認養（草稿）：五個階段的示意圖、卡片試寫、專屬頁示意。
// 不連任何後台，輸入的字只存在瀏覽器的 sessionStorage。
(function () {
    'use strict';

    var BERRY = '#8a1c34', GOLD = '#8f6a1e', LEAF = '#d6c293', COCOA = '#3a2a24';

    var STAGES = [
        { short: '催花', title: '催花開始', note: '調低溫度，讓蘭花準備抽花梗。', tag: '批次照片' },
        { short: '花梗', title: '第一支花梗', note: '花梗冒出來了。', tag: '批次照片' },
        { short: '花苞', title: '第一顆花苞', note: '花梗上結了花苞。', tag: '批次照片' },
        { short: '開花', title: '第一朵花', note: '第一朵開了。', tag: '批次照片' },
        { short: '出貨', title: '包裝出貨', note: '您這一盆裝箱了。', tag: '您這一盆' }
    ];

    function path(d, fill, stroke, width) {
        return '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }

    function petal(cx, cy, rx, ry, turn) {
        return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" transform="rotate(' + turn + ' ' + cx + ' ' + cy + ')" fill="#fff" stroke="' + BERRY + '" stroke-width="1.1"/>';
    }

    function flower(x, y, size) {
        return '<g transform="translate(' + x + ' ' + y + ') scale(' + size + ')">' +
            petal(0, -8, 5, 8, 0) + petal(-6, 7, 4.5, 8, 40) + petal(6, 7, 4.5, 8, -40) +
            petal(-9, -1, 9, 7, -12) + petal(9, -1, 9, 7, 12) +
            '<path d="M0 0C-6 3-5 12 0 13C5 12 6 3 0 0Z" fill="' + BERRY + '"/>' +
            '<circle cx="0" cy="1" r="2.4" fill="#d9b871"/></g>';
    }

    function bud(x, y, r) {
        return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#c4707f" stroke="' + BERRY + '" stroke-width="1.2"/>';
    }

    function leaves() {
        return path('M100 126C80 102 48 104 28 132C52 140 82 137 100 128Z', LEAF, GOLD, 1.8) +
            path('M100 126C122 100 156 102 174 130C150 139 120 137 100 128Z', LEAF, GOLD, 1.8) +
            path('M98 126C84 108 82 92 90 78C105 91 109 110 102 126Z', LEAF, GOLD, 1.8) +
            path('M97 126C80 118 56 118 40 130M103 126C122 117 144 118 162 129M99 124C94 110 91 98 91 86', 'none', GOLD, 1);
    }

    function pot() {
        return path('M70 134H130L122 166H78Z', COCOA, COCOA, 2) +
            '<rect x="65" y="126" width="70" height="10" rx="2" fill="#5a4238"/>';
    }

    var LONG_SPIKE = 'M104 126C108 88 104 44 130 32C146 25 160 30 168 42';

    function art(index) {
        var parts = '';
        if (index === 0) {
            parts = leaves() + pot() +
                '<rect x="157" y="42" width="9" height="40" rx="4.5" fill="#fff" stroke="' + COCOA + '" stroke-width="1.6"/>' +
                '<circle cx="161.5" cy="86" r="9" fill="' + BERRY + '"/><rect x="160" y="62" width="3" height="22" fill="' + BERRY + '"/>';
        } else if (index === 1) {
            parts = leaves() + path('M104 126C112 104 109 86 120 68', 'none', GOLD, 3.2) + bud(121, 66, 3.5) + pot();
        } else if (index === 2) {
            parts = leaves() + path(LONG_SPIKE, 'none', GOLD, 3) + bud(133, 31, 7) + bud(150, 29, 5.5) + bud(163, 36, 4.5) + bud(170, 45, 3.5) + pot();
        } else if (index === 3) {
            parts = leaves() + path(LONG_SPIKE, 'none', GOLD, 3) + bud(154, 29, 5.5) + bud(165, 38, 4.5) + bud(171, 47, 3.5) + flower(128, 36, 1.25) + pot();
        } else {
            parts = path('M100 112C96 72 92 56 118 40C134 32 150 38 156 50', 'none', GOLD, 3) +
                flower(84, 66, 1.05) + flower(112, 40, 1.15) + flower(146, 52, 1.0) +
                path('M54 100H146V166H54Z', '#f4e8cf', GOLD, 2) +
                path('M100 100V166M54 128H146', 'none', BERRY, 7) +
                path('M100 128C84 112 72 122 84 130C90 134 96 132 100 128C116 112 128 122 116 130C110 134 104 132 100 128Z', BERRY, BERRY, 2);
        }
        return '<svg viewBox="0 0 200 172" role="img" aria-label="示意圖：' + STAGES[index].title + '">' + parts + '</svg>';
    }

    function stored(key) {
        try { return window.sessionStorage.getItem('adopt-' + key) || ''; } catch (e) { return ''; }
    }

    function store(key, value) {
        try { window.sessionStorage.setItem('adopt-' + key, value); } catch (e) { /* 無法儲存就只顯示在本頁 */ }
    }

    // 卡片：沒填就留頁面上原本的示範字
    ['msg', 'sender'].forEach(function (key) {
        var targets = document.querySelectorAll('[data-card="' + key + '"]');
        var fallback = targets.length ? targets[0].textContent : '';
        var input = document.getElementById(key);
        function show(value) {
            targets.forEach(function (el) { el.textContent = value.trim() ? value : fallback; });
        }
        show(stored(key));
        if (input) {
            input.value = stored(key);
            input.addEventListener('input', function () {
                store(key, input.value);
                show(input.value);
            });
        }
    });

    var moments = document.getElementById('moments');
    if (moments) {
        moments.innerHTML = STAGES.map(function (s, i) {
            return '<li class="moment">' + art(i) + '<div><strong>' + s.title + '</strong><span class="tag">' + s.tag + '</span></div></li>';
        }).join('');
    }

    var switcher = document.getElementById('switch');
    if (switcher) {
        var now = document.getElementById('now');
        var timeline = document.getElementById('timeline');

        function select(current) {
            var s = STAGES[current];
            now.innerHTML = art(current) + '<h2>' + s.title + '</h2><p>' + s.note + '</p><span class="tag">' + s.tag + '</span>' +
                '<small>示意圖。正式版這裡放實拍照片。</small>';
            timeline.innerHTML = STAGES.map(function (item, i) {
                var state = i < current ? 'done' : i === current ? 'current' : 'pending';
                var label = i < current ? '已傳給您' : i === current ? '最新消息' : '還沒到';
                return '<li class="' + state + '"><strong>' + item.title + '</strong><span>' + label + '</span></li>';
            }).join('');
            switcher.querySelectorAll('button').forEach(function (button, i) {
                button.setAttribute('aria-pressed', String(i === current));
            });
        }

        STAGES.forEach(function (s, i) {
            var button = document.createElement('button');
            button.type = 'button';
            button.textContent = s.short;
            button.addEventListener('click', function () { select(i); });
            switcher.appendChild(button);
        });
        select(2);
    }
})();
