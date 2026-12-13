// Complete Japanese Kana Dataset: Seion (46), Dakuon & Handakuon (25), Yoon (33)
window.KANA_DATA = (function () {
  // Seion rows in standard 5-column Gojuon order (a, i, u, e, o). Null denotes empty slot.
  const seionRows = [
    {
      id: 'a-row',
      label: 'あ行',
      items: [
        { h: 'あ', k: 'ア', r: 'a', row: 'あ行', col: 'a' },
        { h: 'い', k: 'イ', r: 'i', row: 'あ行', col: 'i' },
        { h: 'う', k: 'ウ', r: 'u', row: 'あ行', col: 'u' },
        { h: 'え', k: 'エ', r: 'e', row: 'あ行', col: 'e' },
        { h: 'お', k: 'オ', r: 'o', row: 'あ行', col: 'o' },
      ],
    },
    {
      id: 'ka-row',
      label: 'か行',
      items: [
        { h: 'か', k: 'カ', r: 'ka', row: 'か行', col: 'a' },
        { h: 'き', k: 'キ', r: 'ki', row: 'か行', col: 'i' },
        { h: 'く', k: 'ク', r: 'ku', row: 'か行', col: 'u' },
        { h: 'け', k: 'ケ', r: 'ke', row: 'か行', col: 'e' },
        { h: 'こ', k: 'コ', r: 'ko', row: 'か行', col: 'o' },
      ],
    },
    {
      id: 'sa-row',
      label: 'さ行',
      items: [
        { h: 'さ', k: 'サ', r: 'sa', row: 'さ行', col: 'a' },
        { h: 'し', k: 'シ', r: 'shi', row: 'さ行', col: 'i' },
        { h: 'す', k: 'ス', r: 'su', row: 'さ行', col: 'u' },
        { h: 'せ', k: 'セ', r: 'se', row: 'さ行', col: 'e' },
        { h: 'そ', k: 'ソ', r: 'so', row: 'さ行', col: 'o' },
      ],
    },
    {
      id: 'ta-row',
      label: 'た行',
      items: [
        { h: 'た', k: 'タ', r: 'ta', row: 'た行', col: 'a' },
        { h: 'ち', k: 'チ', r: 'chi', row: 'た行', col: 'i' },
        { h: 'つ', k: 'ツ', r: 'tsu', row: 'た行', col: 'u' },
        { h: 'て', k: 'テ', r: 'te', row: 'た行', col: 'e' },
        { h: 'と', k: 'ト', r: 'to', row: 'た行', col: 'o' },
      ],
    },
    {
      id: 'na-row',
      label: 'な行',
      items: [
        { h: 'な', k: 'ナ', r: 'na', row: 'な行', col: 'a' },
        { h: 'に', k: 'ニ', r: 'ni', row: 'な行', col: 'i' },
        { h: 'ぬ', k: 'ヌ', r: 'nu', row: 'な行', col: 'u' },
        { h: 'ね', k: 'ネ', r: 'ne', row: 'な行', col: 'e' },
        { h: 'の', k: 'ノ', r: 'no', row: 'な行', col: 'o' },
      ],
    },
    {
      id: 'ha-row',
      label: 'は行',
      items: [
        { h: 'は', k: 'ハ', r: 'ha', row: 'は行', col: 'a' },
        { h: 'ひ', k: 'ヒ', r: 'hi', row: 'は行', col: 'i' },
        { h: 'ふ', k: 'フ', r: 'fu', row: 'は行', col: 'u' },
        { h: 'へ', k: 'ヘ', r: 'he', row: 'は行', col: 'e' },
        { h: 'ほ', k: 'ホ', r: 'ho', row: 'は行', col: 'o' },
      ],
    },
    {
      id: 'ma-row',
      label: 'ま行',
      items: [
        { h: 'ま', k: 'マ', r: 'ma', row: 'ま行', col: 'a' },
        { h: 'み', k: 'ミ', r: 'mi', row: 'ま行', col: 'i' },
        { h: 'む', k: 'ム', r: 'mu', row: 'ま行', col: 'u' },
        { h: 'め', k: 'メ', r: 'me', row: 'ま行', col: 'e' },
        { h: 'も', k: 'モ', r: 'mo', row: 'ま行', col: 'o' },
      ],
    },
    {
      id: 'ya-row',
      label: 'や行',
      items: [
        { h: 'や', k: 'ヤ', r: 'ya', row: 'や行', col: 'a' },
        null,
        { h: 'ゆ', k: 'ユ', r: 'yu', row: 'や行', col: 'u' },
        null,
        { h: 'よ', k: 'ヨ', r: 'yo', row: 'や行', col: 'o' },
      ],
    },
    {
      id: 'ra-row',
      label: 'ら行',
      items: [
        { h: 'ら', k: 'ラ', r: 'ra', row: 'ら行', col: 'a' },
        { h: 'り', k: 'リ', r: 'ri', row: 'ら行', col: 'i' },
        { h: 'る', k: 'ル', r: 'ru', row: 'ら行', col: 'u' },
        { h: 'れ', k: 'レ', r: 're', row: 'ら行', col: 'e' },
        { h: 'ろ', k: 'ロ', r: 'ro', row: 'ら行', col: 'o' },
      ],
    },
    {
      id: 'wa-row',
      label: 'わ行',
      items: [
        { h: 'わ', k: 'ワ', r: 'wa', row: 'わ行', col: 'a' },
        null,
        null,
        null,
        { h: 'を', k: 'ヲ', r: 'wo', row: 'わ行', col: 'o', note: '作助词时常读作 o' },
      ],
    },
    {
      id: 'n-row',
      label: '拨音',
      items: [
        { h: 'ん', k: 'ン', r: 'n', row: '拨音', col: 'a', note: '鼻音，不单独成音节开头' },
        null,
        null,
        null,
        null,
      ],
    },
  ];

  const dakuonRows = [
    {
      id: 'ga-row',
      label: 'が行',
      items: [
        { h: 'が', k: 'ガ', r: 'ga', row: 'が行', col: 'a' },
        { h: 'ぎ', k: 'ギ', r: 'gi', row: 'が行', col: 'i' },
        { h: 'ぐ', k: 'グ', r: 'gu', row: 'が行', col: 'u' },
        { h: 'げ', k: 'ゲ', r: 'ge', row: 'が行', col: 'e' },
        { h: 'ご', k: 'ゴ', r: 'go', row: 'が行', col: 'o' },
      ],
    },
    {
      id: 'za-row',
      label: 'ざ行',
      items: [
        { h: 'ざ', k: 'ザ', r: 'za', row: 'ざ行', col: 'a' },
        { h: 'じ', k: 'ジ', r: 'ji', row: 'ざ行', col: 'i' },
        { h: 'ず', k: 'ズ', r: 'zu', row: 'ざ行', col: 'u' },
        { h: 'ぜ', k: 'ゼ', r: 'ze', row: 'ざ行', col: 'e' },
        { h: 'ぞ', k: 'ゾ', r: 'zo', row: 'ざ行', col: 'o' },
      ],
    },
    {
      id: 'da-row',
      label: 'だ行',
      items: [
        { h: 'だ', k: 'ダ', r: 'da', row: 'だ行', col: 'a' },
        { h: 'ぢ', k: 'ヂ', r: 'ji', row: 'だ行', col: 'i', note: '罗马字输入常为 di，发音同じ' },
        { h: 'づ', k: 'ヅ', r: 'zu', row: 'だ行', col: 'u', note: '罗马字输入常为 du，发音同ず' },
        { h: 'で', k: 'デ', r: 'de', row: 'だ行', col: 'e' },
        { h: 'ど', k: 'ド', r: 'do', row: 'だ行', col: 'o' },
      ],
    },
    {
      id: 'ba-row',
      label: 'ば行',
      items: [
        { h: 'ば', k: 'バ', r: 'ba', row: 'ば行', col: 'a' },
        { h: 'び', k: 'ビ', r: 'bi', row: 'ば行', col: 'i' },
        { h: 'ぶ', k: 'ブ', r: 'bu', row: 'ば行', col: 'u' },
        { h: 'べ', k: 'ベ', r: 'be', row: 'ば行', col: 'e' },
        { h: 'ぼ', k: 'ボ', r: 'bo', row: 'ば行', col: 'o' },
      ],
    },
    {
      id: 'pa-row',
      label: 'ぱ行',
      items: [
        { h: 'ぱ', k: 'パ', r: 'pa', row: 'ぱ行', col: 'a' },
        { h: 'ぴ', k: 'ピ', r: 'pi', row: 'ぱ行', col: 'i' },
        { h: 'ぷ', k: 'プ', r: 'pu', row: 'ぱ行', col: 'u' },
        { h: 'ぺ', k: 'ペ', r: 'pe', row: 'ぱ行', col: 'e' },
        { h: 'ぽ', k: 'ポ', r: 'po', row: 'ぱ行', col: 'o' },
      ],
    },
  ];

  const yoonRows = [
    {
      id: 'kya-row',
      label: 'きゃ行',
      items: [
        { h: 'きゃ', k: 'キャ', r: 'kya', row: 'きゃ行', col: 'ya' },
        { h: 'きゅ', k: 'キュ', r: 'kyu', row: 'きゃ行', col: 'yu' },
        { h: 'きょ', k: 'キョ', r: 'kyo', row: 'きゃ行', col: 'yo' },
      ],
    },
    {
      id: 'sha-row',
      label: 'しゃ行',
      items: [
        { h: 'しゃ', k: 'シャ', r: 'sha', row: 'しゃ行', col: 'ya' },
        { h: 'しゅ', k: 'シュ', r: 'shu', row: 'しゃ行', col: 'yu' },
        { h: 'しょ', k: 'ショ', r: 'sho', row: 'しゃ行', col: 'yo' },
      ],
    },
    {
      id: 'cha-row',
      label: 'ちゃ行',
      items: [
        { h: 'ちゃ', k: 'チャ', r: 'cha', row: 'ちゃ行', col: 'ya' },
        { h: 'ちゅ', k: 'チュ', r: 'chu', row: 'ちゃ行', col: 'yu' },
        { h: 'ちょ', k: 'チョ', r: 'cho', row: 'ちゃ行', col: 'yo' },
      ],
    },
    {
      id: 'nya-row',
      label: 'にゃ行',
      items: [
        { h: 'にゃ', k: 'ニャ', r: 'nya', row: 'にゃ行', col: 'ya' },
        { h: 'にゅ', k: 'ニュ', r: 'nyu', row: 'にゃ行', col: 'yu' },
        { h: 'にょ', k: 'ニョ', r: 'nyo', row: 'にゃ行', col: 'yo' },
      ],
    },
    {
      id: 'hya-row',
      label: 'ひゃ行',
      items: [
        { h: 'ひゃ', k: 'ヒャ', r: 'hya', row: 'ひゃ行', col: 'ya' },
        { h: 'ひゅ', k: 'ヒュ', r: 'hyu', row: 'ひゃ行', col: 'yu' },
        { h: 'ひょ', k: 'ヒョ', r: 'hyo', row: 'ひゃ行', col: 'yo' },
      ],
    },
    {
      id: 'mya-row',
      label: 'みゃ行',
      items: [
        { h: 'みゃ', k: 'ミャ', r: 'mya', row: 'みゃ行', col: 'ya' },
        { h: 'みゅ', k: 'ミュ', r: 'myu', row: 'みゃ行', col: 'yu' },
        { h: 'みょ', k: 'ミョ', r: 'myo', row: 'みゃ行', col: 'yo' },
      ],
    },
    {
      id: 'rya-row',
      label: 'りゃ行',
      items: [
        { h: 'りゃ', k: 'リャ', r: 'rya', row: 'りゃ行', col: 'ya' },
        { h: 'りゅ', k: 'リュ', r: 'ryu', row: 'りゃ行', col: 'yu' },
        { h: 'りょ', k: 'リョ', r: 'ryo', row: 'りゃ行', col: 'yo' },
      ],
    },
    {
      id: 'gya-row',
      label: 'ぎゃ行',
      items: [
        { h: 'ぎゃ', k: 'ギャ', r: 'gya', row: 'ぎゃ行', col: 'ya' },
        { h: 'ぎゅ', k: 'ギュ', r: 'gyu', row: 'ぎゃ行', col: 'yu' },
        { h: 'ぎょ', k: 'ギョ', r: 'gyo', row: 'ぎゃ行', col: 'yo' },
      ],
    },
    {
      id: 'ja-row',
      label: 'じゃ行',
      items: [
        { h: 'じゃ', k: 'ジャ', r: 'ja', row: 'じゃ行', col: 'ya' },
        { h: 'じゅ', k: 'ジュ', r: 'ju', row: 'じゃ行', col: 'yu' },
        { h: 'じょ', k: 'ジョ', r: 'jo', row: 'じゃ行', col: 'yo' },
      ],
    },
    {
      id: 'bya-row',
      label: 'びゃ行',
      items: [
        { h: 'びゃ', k: 'ビャ', r: 'bya', row: 'びゃ行', col: 'ya' },
        { h: 'びゅ', k: 'ビュ', r: 'byu', row: 'びゃ行', col: 'yu' },
        { h: 'びょ', k: 'ビョ', r: 'byo', row: 'びゃ行', col: 'yo' },
      ],
    },
    {
      id: 'pya-row',
      label: 'ぴゃ行',
      items: [
        { h: 'ぴゃ', k: 'ピャ', r: 'pya', row: 'ぴゃ行', col: 'ya' },
        { h: 'ぴゅ', k: 'ピュ', r: 'pyu', row: 'ぴゃ行', col: 'yu' },
        { h: 'ぴょ', k: 'ピョ', r: 'pyo', row: 'ぴゃ行', col: 'yo' },
      ],
    },
  ];

  function flatten(rows, category) {
    const out = [];
    rows.forEach((row) => {
      row.items.forEach((item) => {
        if (item) {
          out.push({
            ...item,
            category,
            rowId: row.id,
            id: `${category}-${item.h}`,
          });
        }
      });
    });
    return out;
  }

  const seionList = flatten(seionRows, 'seion');
  const dakuonList = flatten(dakuonRows, 'dakuon');
  const yoonList = flatten(yoonRows, 'yoon');
  const allList = [...seionList, ...dakuonList, ...yoonList];

  return {
    seionRows,
    dakuonRows,
    yoonRows,
    seionList,
    dakuonList,
    yoonList,
    allList,
  };
})();
