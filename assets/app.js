/* 《音乐的构造与表达》导航与主题 */
(function () {
  // 主题切换与持久化
  let savedTheme;
  try {
    savedTheme = localStorage.getItem('music-book-theme');
  } catch {
    /* 禁用存储时仅保留本页设置 */
  }
  if (
    savedTheme === 'dark' ||
    (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)
  ) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }

  window.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.querySelector('.sidebar');
    sidebar.innerHTML = `
      <button class="theme-toggle menu-button" aria-controls="contents" aria-expanded="false">全书目录</button>
      <nav id="contents" aria-label="全书目录">
        <a class="book-brand" href="index.html">
          <span class="part-tag">数字音乐创作教程</span>
          <span class="book-title">音乐的构造与表达</span>
        </a>

        <div class="nav-section-title">总览</div>
        <ul class="nav-list">
          <li><a href="index.html"><span class="ch-num">00</span>导言与目录</a></li>
        </ul>

        <div class="nav-section-title">第一篇 · 音乐的基本材料</div>
        <ul class="nav-list">
          <li><a href="chapter-01.html"><span class="ch-num">01</span>声音如何成为音乐</a></li>
          <li><a href="chapter-02.html"><span class="ch-num">02</span>键盘与音高空间</a></li>
          <li><a href="chapter-03.html"><span class="ch-num">03</span>音乐的时间坐标</a></li>
          <li><a class="pending" aria-disabled="true" title="后续章节待编"><span class="ch-num">04</span>数字音乐工作台</a></li>
        </ul>

        <div class="nav-section-title">第二篇 · 时间与律动</div>
        <ul class="nav-list">
          <li><a href="chapter-05.html"><span class="ch-num">05</span>节奏的骨架</a></li>
          <li><a href="chapter-06.html"><span class="ch-num">06</span>律动的产生</a></li>
          <li><a class="pending" aria-disabled="true" title="后续章节待编"><span class="ch-num">07</span>鼓与低音</a></li>
          <li><a class="pending" aria-disabled="true" title="后续章节待编"><span class="ch-num">08</span>多层节奏的组织</a></li>
        </ul>

        <div class="nav-section-title">后续篇目规划</div>
        <ul class="nav-list">
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅲ</span>音高与旋律（第 9–12 章）</a></li>
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅳ</span>和声与色彩（第 13–16 章）</a></li>
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅴ</span>声部与织体（第 17–20 章）</a></li>
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅵ</span>结构与叙事（第 21–24 章）</a></li>
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅶ</span>音色与声音制作（第 25–28 章）</a></li>
          <li><a class="pending" aria-disabled="true"><span class="ch-num">Ⅷ</span>风格与完整创作（第 29–32 章）</a></li>
        </ul>
      </nav>

      <div class="sidebar-footer">
        <span>离线交互版</span>
        <button id="theme-toggle" class="theme-toggle" type="button">夜间纸面</button>
      </div>
    `;
    const menu = sidebar.querySelector('.menu-button');
    menu.onclick = () =>
      menu.setAttribute('aria-expanded', menu.getAttribute('aria-expanded') !== 'true');
    const file = location.pathname.split('/').pop() || 'index.html';
    const current = [...sidebar.querySelectorAll('.nav-list a[href]')].find(
      (a) => a.getAttribute('href') === file,
    );
    if (current) {
      current.classList.add('active');
      current.setAttribute('aria-current', 'page');
      const sections = document.createElement('ul');
      sections.className = 'toc-sublist';
      for (const heading of document.querySelectorAll('article h2[id]')) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#' + heading.id;
        link.textContent = [...heading.childNodes].map((node) => node.textContent.trim()).join(' ');
        link.onclick = () => menu.setAttribute('aria-expanded', 'false');
        item.append(link);
        sections.append(item);
      }
      if (sections.childElementCount) current.after(sections);
      if (current.offsetTop > sidebar.clientHeight) sidebar.scrollTop = current.offsetTop - 80;
    }
    const toggleBtn = document.getElementById('theme-toggle');
    if (toggleBtn) {
      const syncLabel = () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        toggleBtn.textContent = isDark ? '浅色纸面' : '夜间纸面';
      };
      syncLabel();
      toggleBtn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const next = isDark ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try {
          localStorage.setItem('music-book-theme', next);
        } catch {
          /* 仍可切换 */
        }
        syncLabel();
      });
    }
  });
})();
