/** @type {import('tailwindcss').Config} */

/*
 * 西财金融投资协会官网 · Tailwind 配置
 *
 * 只保留「主题定义」这一件事。早先这里还挂着 12 个 safelist 生成函数，
 * 现已移除 —— 原因见下方 safelist 处的长注释。
 */
const crimson = {
  50: '#FDF5F3',
  100: '#F9E6E1',
  200: '#F3D8CE',
  300: '#E9BCB1',
  400: '#DE9F95',
  500: '#C4524A',
  600: '#B8312B',
  700: '#9B2827',
  800: '#7F2120',
  900: '#651B1A',
  950: '#3A0E0E',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  // Merge every generated utility into safelist so dynamic class names are not purged
  // ---------------------------------------------------------------------
// safelist：**刻意留空**，不要往里加东西。
//
// 这里曾经由 12 个生成函数拼出约 5300 条工具类（全色彩 × 全前缀 × 全色阶，
// 再加间距 / 边框 / 字重 / 字号 / 行高 / 字距 / 对齐 / 透明度 / 圆角 / 阴影），
// 理由是「怕动态拼出来的类名被 purge 掉」。对照构建实测的代价是：
//
//     CSS 原始 450,274 B → 74,990 B（−83%）
//     CSS gzip  53,155 B → 13,000 B（−76%）
//
// 而视觉**零变化** —— 因为全站没有任何「运行时拼接」的类名：所有动态类名都
// 来自映射表里的完整字面量（AccountManager 的 TONE_CLASS、RequireAuth 的
// RoleBadge tone、ResourceGlyph 等），Tailwind 的静态扫描本来就能看见它们。
// 置空后抽查 bg-brand-50 / text-brand-700 / border-gold-200 / text-flare-700 等
// 9 个动态类名，全部仍在产物 CSS 中。
//
// 若将来真的要写运行时拼接的类名（例如 `text-${shade}-600`），
// 正确做法是改用**映射表**（把候选值写成完整字面量），而不是恢复 safelist。
// ---------------------------------------------------------------------
  safelist: [],
  theme: {
    extend: {
      colors: {
        // 协会主色调：策划案纸面、鲑粉表头与西财朱色带
        brand: crimson,
        gold: {
          50: '#FFF7F3',
          100: '#FFEDE5',
          200: '#FFD6CC',
          300: '#F7B8A6',
          400: '#EA9A84',
          500: '#D47C64',
          600: '#B5614B',
          700: '#8F4A3A',
          800: '#6E3A2E',
          900: '#552E25',
        },
        // 墨色：公开站点白底黑字的中性色阶（900 标题、600 正文、400 弱化）
        ink: {
          50: '#fafafa',
          100: '#f2f2f2',
          200: '#e4e4e4',
          300: '#c9c9c9',
          400: '#9c9c9c',
          500: '#6f6f6f',
          600: '#4d4d4d',
          700: '#383838',
          800: '#232323',
          900: '#141414',
          950: '#0a0a0a',
        },
        flare: crimson,
        wash: '#FFD1D1',
        // 涨跌色：遵循 A 股习惯（红涨绿跌）
        bull: {
          DEFAULT: '#f6465d',
          light: '#ff8095',
          dark: '#c22a41',
        },
        bear: {
          DEFAULT: '#0ecb81',
          light: '#4ce0a5',
          dark: '#0a9c64',
        },
        primary: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
        },
        gray: {
          50: '#f9fafb',
          100: '#f3f4f6',
          200: '#e5e7eb',
          300: '#d1d5db',
          400: '#9ca3af',
          500: '#6b7280',
          600: '#4b5563',
          700: '#374151',
          800: '#1f2937',
          900: '#111827',
        },
      },
      fontFamily: {
        sans: [
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          '"Noto Sans SC"',
          'system-ui',
          'sans-serif',
        ],
        serif: [
          '"Noto Serif SC"',
          '"Source Han Serif SC"',
          '"Songti SC"',
          '"STZhongsong"',
          '"STSong"',
          '"SimSun"',
          'serif',
        ],
        mono: ['Fira Code', 'monospace'],
        num: [
          '"DIN Alternate"',
          '"Bahnschrift"',
          '"Roboto Condensed"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
      },
      spacing: {
        18: '4.5rem',
        88: '22rem',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        card: '0 1px 2px rgba(58,14,14,0.06)',
        'card-hover':
          '0 1px 2px rgba(58,14,14,0.06), 0 14px 32px -22px rgba(155,40,39,0.45)',
        'glow-flare': '0 0 0 3px rgba(155,40,39,0.12)',
        'glow-gold':
          '0 0 0 1px rgba(201,150,26,0.16), 0 0 44px -10px rgba(201,150,26,0.38)',
        'glow-bull':
          '0 0 0 1px rgba(226,59,46,0.16), 0 0 44px -10px rgba(226,59,46,0.42)',
        'glow-bear':
          '0 0 0 1px rgba(16,163,110,0.16), 0 0 44px -10px rgba(16,163,110,0.38)',
      },
      backgroundImage: {
      },
      transitionTimingFunction: {
        // 有回弹感的缓动，用于入场与悬停
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'bounce-slow': 'bounce 2s infinite',
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        // ⚠️ 跑马灯的 `marquee` / `marquee2` **不在这里注册**。
        // `Marquee` 组件用内联 animation 直接引用关键帧名（时长需按内容长度动态计算），
        // 不会用到 `animate-marquee` 工具类；而 Tailwind 只为「被 animate-* 引用的」
        // keyframes 生成 @keyframes，注册在这里等于永不产出。两份定义都移到了
        // `src/index.css` 的 @keyframes marquee / marquee2。
        // 数据刷新时的闪烁
        blink: 'blink 1.1s step-end infinite',
        // 进度条生长
        grow: 'grow 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        // 首屏文案：上浮 + 去模糊，逐条错峰出现
        rise: 'rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        /*
         * ⚠️ `marquee` / `marquee2` 的关键帧**故意不在此处定义**。
         *
         * 它们原先写在这里，于是 Tailwind 因为「没有 animate-marquee 类引用」
         * 而从未把 @keyframes 输出到产物 —— 全站跑马灯一直是静止的（见 index.css 注释）。
         * 现统一移到 `src/index.css`。
         */
        blink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.2' },
        },
        grow: {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
        rise: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [
    function ({ addUtilities }) {
      const newUtilities = {
        '.text-balance': {
          'text-wrap': 'balance',
        },
      };
      addUtilities(newUtilities);
    },
  ],
  // 刻意不设 darkMode：全站锁定浅色主题（禁 bg-night-* / text-white 深色面），
  // 源码里没有任何 dark: 变体，写 darkMode: 'class' 只会给后来者错觉。
};
