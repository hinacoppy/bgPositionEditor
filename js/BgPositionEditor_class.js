//BgPositionEditor_class.js
// BG_position_editor 用 JavaScript
// (C)hinacoppy 2018 -- 2026
// 2026.9.2 脱jQuery
'use strict';

class BgPositionEditor {
  constructor() {
    //広域変数
    this.rotation = 'cw';
    this.durty_analysis = true;
    this.durty_drawboard = true;
    //CSS側でdisplay:noneが既定になっている要素(.rotation_rev等)を正しく再表示するための状態
    //非表示にする直前の実際のdisplay値を覚えておき、再表示時にそれを復元する(jQueryのshow()/hide()と同じ考え方)。
    //覚えがない場合(CSSクラス側でdisplay:noneが指定されている等、JSで一度も隠していない場合)は
    //タグ本来の既定display値(table, table-row等)で復元する。
    this.savedDisplay = new WeakMap();
    this.defaultDisplayCache = {};
    this.setEventHandler();
    this.prepareFloatWindow();

    this.hideEl(document.getElementById("checkerwindow")); //初期状態は非表示
    if (this.isGithub()) {
      document.querySelectorAll('.hidewhengithub').forEach(el => this.hideEl(el)); //GitHubで使わない機能は非表示
    }
    this.parseQuery(); //location.searchを確認
  }

  getDefaultDisplay(tagName) {
    //タグ本来の既定display値(table, table-row等)を調べる。同じタグは結果をキャッシュする
    const tag = tagName.toLowerCase();
    if (!(tag in this.defaultDisplayCache)) {
      const probe = document.createElement(tag);
      document.body.appendChild(probe);
      this.defaultDisplayCache[tag] = getComputedStyle(probe).display;
      probe.remove();
    }
    return this.defaultDisplayCache[tag];
  }

  showEl(el) {
    //要素を再表示する(隠す前のdisplay値、なければタグの既定display値を使う)
    el.style.display = this.savedDisplay.get(el) || this.getDefaultDisplay(el.tagName);
  }

  hideEl(el) {
    //要素を非表示にする(復元用に隠す直前のdisplay値を覚えておく)
    const current = getComputedStyle(el).display;
    if (current !== 'none') {
      this.savedDisplay.set(el, current);
    }
    el.style.display = 'none';
  }

  prepareFloatWindow() {
    //[Draw the Board]で開くモーダルウィンドウを準備
    this.boardwindow = new FloatWindow({
      hoverid:  '#boardImg',       //擬似ウィンドウのID
      headid:   '#boardImgHeader', //ドラッグ移動可能な要素のID
      bodyid:   '#boardImgBody',   //最小化(非表示)される部分
      maxbtn:   '#maxBtn',         //擬似ウィンドウ最大化(再表示)
      minbtn:   '#minBtn',         //擬似ウィンドウ最小化
      closebtn: '#closeBtn',       //擬似ウィンドウを閉じる要素のID
      left:     '900px',           //擬似ウィンドウの表示位置
      top:      '30px',            //擬似ウィンドウの表示位置
      width:    '472px',           //擬似ウィンドウのwidth
      height:   '480px'            //擬似ウィンドウのheight
    });

    //[Analyse]で開くモーダルウィンドウを準備
    this.analysewindow = new FloatWindow({
      hoverid:  '#analysisResult',
      headid:   '#analysisResultHeader',
      bodyid:   '#analysisResultBody',
      maxbtn:   '#maxBtnAnl',
      minbtn:   '#minBtnAnl',
      closebtn: '#closeBtnAnl',
      width:    '40%',
      height:   '330px'
    });
  }

  //入力のXGIDを解析し、結果をボードエディタ、シチュエーションエディタに反映
  gamen_ni_hanei(xgid) {
    const xgidstr = (xgid) ? xgid : "XGID=--------------------------:0:0:1:00:0:0:0:0:10";
    const regexp = /XGID=(.+?):(.+?):(.+?):(.+?):(.+?):(.+?):(.+?):(.+?):(.+?):(.+?)$/;
    const z = xgidstr.match(regexp);
    const pos=z[1], cubeval=z[2], cubeowner=z[3], turn=z[4], dice=z[5],
          sc1=z[6], sc2=z[7], jacoby=z[8], crawford=z[8], matchlen=z[9], maxcube=z[10];
    let gamemode;

    document.getElementById('xgid').value = xgidstr;
    document.getElementById('matchlength').value = matchlen;
    document.getElementById('score1').value = sc1;
    document.getElementById('score2').value = sc2;
    document.getElementById('position').value = pos;
    document.querySelectorAll('#dice1, #dice2, #dice3, #dice4').forEach(el => el.value = dice);
    document.getElementById('maxcube').value = maxcube;
    document.getElementById('position').value = pos;
    document.getElementById('maxcubeval').textContent = '(' + this.get_cubevaltext(maxcube) + ')';
    const gamemodeRadios = document.querySelectorAll('[name="gamemode"]');
    if (matchlen != 0) {
      gamemodeRadios[0].checked = true;
      gamemode = gamemodeRadios[0].value; //matchgame
    } else {
      gamemodeRadios[1].checked = true;
      gamemode = gamemodeRadios[1].value; //moneygame
    }
    const crawfordRadios = document.querySelectorAll('[name="crawford"]');
    if (gamemode == 'matchgame' && crawford != 0) {
      crawfordRadios[1].checked = true;
    } else {
      crawfordRadios[0].checked = true;
    }
    const cubeownerRadios = document.querySelectorAll('[name="cubeowner"]');
    switch(cubeowner) {
      case '0':
        cubeownerRadios[0].checked = true;
        break;
      case '1':
        cubeownerRadios[1].checked = true;
        break;
      case '-1':
        cubeownerRadios[2].checked = true;
        break;
    }
    const turnRadios = document.querySelectorAll('[name="turn"]');
    switch(turn) {
      case '1':
        turnRadios[0].checked = true;
        break;
      case '-1':
        turnRadios[1].checked = true;
        break;
    }
    document.querySelectorAll('[name="jacoby"]')[jacoby].checked = true;
    document.querySelector('[name="cubevalue"]').value = cubeval;
    this.position_ni_hanei(pos);
    this.calc_boff(pos);
    this.gamemode_css(gamemode);
    this.turn_ni_hanei(turn);
    this.cube_wo_hyoji(cubeowner, cubeval, gamemode, crawford);
    this.show_pip();
  }

  //turnによって表示を変更
  turn_ni_hanei(turn) {
    switch(turn) {
      case '1':
        document.querySelectorAll('.turn0').forEach(el => this.showEl(el));
        document.querySelectorAll('.turn1').forEach(el => this.hideEl(el));
        break;
      case '-1':
        document.querySelectorAll('.turn1').forEach(el => this.showEl(el));
        document.querySelectorAll('.turn0').forEach(el => this.hideEl(el));
        break;
    }
  }

  //キューブを表示
  cube_wo_hyoji(cubeown, cubeval, gamemode, crawford) {
    let align, cubestr;

    if (gamemode == 'matchgame' && crawford != 0) {
      cubestr = "Cr";
      align = "0";
    } else {
      cubestr = this.get_cubevaltext(cubeval);
      switch(cubeown) {
      case "0":
        align = "0"; break;
      case "1":
        align = "1"; break;
      case "-1":
        align = "2"; break;
      }
    }
    document.querySelectorAll('.cube').forEach(el => el.textContent = "");
    document.getElementById('cubef' + align).textContent = '[' + cubestr + ']';
    document.getElementById('cuber' + align).textContent = '[' + cubestr + ']';
  }

  //ポジションの情報をボードエディタに反映
  position_ni_hanei(position) {
    const poslist = position.split('');
    for (let p=0; p<poslist.length; p++) {
      const ch = poslist[p];
      this.draw_checker(p, ch);
    }
  }

  //ジャコビーフラグ(クロフォードフラグ)を設定
  check_jb_cf() {
    const gm = document.querySelector('[name="gamemode"]:checked').value;
    const jb = document.querySelector('[name="jacoby"]:checked').value;
    const cf = document.querySelector('[name="crawford"]:checked').value;
    const rr = (gm == 'moneygame') ? jb : 0;
    const rs = (gm == 'matchgame' && cf == 1) ? 1 : rr;
    return rs;
  }

  //maxcubeのキューブバリューを計算する
  get_cubevaltext(cube) {
    return Math.pow(2, cube);
  }

  //Pipを計算し、表示する
  show_pip() {
    const xgstr = document.getElementById('xgid').value;
    const xgid = new Xgid(xgstr);
    const pipinfo = "Pips ★= " + xgid.get_pip(1) + " ▲= " + xgid.get_pip(-1);
    document.getElementById("pipinfo").textContent = pipinfo;
  }

  //ベアオフの数を計算・表示する。負数の場合は警告(赤文字)
  calc_boff(position) {
    let boffw = 15;
    let boffb = 15;
    let n;
    const poslist = position.split('');
    for (let i=0; i<poslist.length; i++) {
      const c = poslist[i];
      if ( c.match(/[A-Z]/) ) {
        n = c.charCodeAt(0) - "A".charCodeAt(0) + 1;
        boffb -= n;
      }
      if ( c.match(/[a-z]/) ) {
        n = c.charCodeAt(0) - "a".charCodeAt(0) + 1;
        boffw -= n;
      }
    }

    document.querySelectorAll('#boff-bf, #boff-br').forEach(el => {
      el.textContent = boffb;
      el.style.color = boffb < 0 ? "red" : "initial";
      el.style.fontWeight = boffb < 0 ? "bold" : "initial";
    });
    document.querySelectorAll('#boff-wf, #boff-wr').forEach(el => {
      el.textContent = boffw;
      el.style.color = boffw < 0 ? "red" : "initial";
      el.style.fontWeight = boffw < 0 ? "bold" : "initial";
    });
  }

  get_checkercol(which) {
    const editormode = document.querySelector('[name="editorMode"]:checked').value;
    let checkercol = which;
    if (editormode == "onebutton") {
      const checkerColor = document.querySelector('[name="checkerColor"]:checked').value;
      checkercol = parseInt(checkerColor);
    }
    const plusminus = 2 - checkercol; // 1(left click) ==> 1, 3(right click) ==> -1
    return plusminus;
  }

  //クリックされたポイントと左右どちらのクリックかを元にポジションを編集
  edit_position3(pt, num, plusminus) {
    const position = document.getElementById('position').value;
    const poslist = position.split('');
    const ch = poslist[pt];
    const numbf = this.char2num(ch);

    if (pt ==  0 && plusminus ==  1) { return; } //バーのコマは増やせる方向が一方だけ
    if (pt == 25 && plusminus == -1) { return; }

    const numaf = (num == 5 && Math.abs(numbf) >= 5 && numbf * plusminus > 0) ? numbf + plusminus : num * plusminus;
    //5の位置のクリックでは、同色で増やす方向のときは一つ増やす、別色の時は入れ替える

    const chnew = this.num2char(numaf);

    poslist[pt] = chnew;
    const nextpos = poslist.join('');

    const positionEl = document.getElementById('position');
    positionEl.value = nextpos;
    positionEl.dispatchEvent(new Event('change', { bubbles: true })); //XGIDを編集するためにchangeイベントを発火

    this.draw_checker(pt, chnew);
    this.calc_boff(nextpos); //ベアオフを数える
    this.show_pip();
  }

  //ポイントに駒を表示
  draw_checker(pt, ch) {
    const num = this.char2num(ch);
    const col = this.select_col(num);
    const pts = ("00" + pt).slice(-2);
    for (let p = 1; p <= 5; p++) {
      const str = this.make_pt_str(p, num);
      const fcell = document.getElementById("p" + pts + "f" + p);
      fcell.textContent = str;
      fcell.style.color = col;
      const rcell = document.getElementById("p" + pts + "r" + p);
      rcell.textContent = str;
      rcell.style.color = col;
    }
  }

  //ポイントに表示する駒
  make_pt_str(pos, num) {
    let str;
    const absnm = Math.abs(num);
    if (pos > absnm) {
      str = " ";
    } else if (pos == 5 && absnm >= 6) {
      str = absnm;
    } else if (num > 0) {
      str = "★";
    } else if (num < 0) {
      str = "▲";
    }
    return str;
  }

  //駒に色を付ける
  select_col(num) {
    let col = "initial"; //num == 0
    if (num > 0) {
      col = "blue";
    } else if (num < 0) {
      col = "red";
    }
    return col;
  }

  //ポジション文字(A-Za-z)を数字に変換
  char2num(c) {
    let n;
    if ( c.match(/[A-Z]/) ) {
      n = c.charCodeAt(0) - 'A'.charCodeAt(0) + 1;
    } else if ( c.match(/[a-z]/) ) {
      n = -1 * (c.charCodeAt(0) - 'a'.charCodeAt(0) + 1);
    } else { // c == '-'
      n = 0;
    }
    return n;
  }

  //数字をポジション文字(A-Za-z)に変換
  num2char(n) {
    let c;
    if (n > 0) {
      c = String.fromCharCode("A".charCodeAt(0) + Math.abs(n) - 1);
    } else if (n < 0) {
      c = String.fromCharCode("a".charCodeAt(0) + Math.abs(n) - 1);
    } else { // n == 0
      c = '-';
    }
    return c;
  }

  //画面のデータを元にXGIDを組み立て
  xgidout_wo_kumitate() {
    const gamemode = document.querySelector('[name="gamemode"]:checked').value;
    const cubeval  = document.querySelector('[name="cubevalue"]').value;
    const cubeown  = document.querySelector('[name="cubeowner"]:checked').value;
    const turn     = document.querySelector('[name="turn"]:checked').value;
    const dice     = document.getElementById('dice1').value;
    let   sc1      = document.getElementById('score1').value;
    let   sc2      = document.getElementById('score2').value;
    const jbcf     = this.check_jb_cf();
    let   matchlen = document.getElementById('matchlength').value;
    const maxcube  = document.getElementById('maxcube').value;
    const pos      = document.getElementById('position').value;
    if (gamemode == "moneygame") {
      sc1 = sc2 = matchlen = 0;
    }
    const xgidout = 'XGID='+pos+':'+cubeval+':'+cubeown+':'+turn+':'+dice+':'+sc1+':'+sc2+':'+jbcf+':'+matchlen+':'+maxcube;
    return xgidout;
  }

  //htmlボードを生成(GnuBG, Itikawa)
  make_htmlboard(xgid, boardtype, rotation) {
    const html = new HtmlBoard(xgid);
    html.boardtype = boardtype;
    html.rotation = rotation;
    html.imgpath  = this.get_imgpath(boardtype);;
    const bgboard = html.get_board_html();
  //  const pipinfo = html.get_pipinfo();
    const bdwidth = html.get_bdwidth();
    const bgboardEl = document.getElementById('bgboard');
    this.showEl(bgboardEl);
    bgboardEl.innerHTML = bgboard;
    bgboardEl.style.width = bdwidth;
  //  document.getElementById('pipinfo').textContent = pipinfo;
    setTimeout(() => { this.draw_canvas() }, 500); //show().html()が終わるのをしばらく待つ
    setTimeout(() => { this.hideEl(bgboardEl); }, 2000); //draw_canvas()が終わったころに非表示にする
    this.durty_drawboard = false;
  }

  //xgfontボードを生成
  make_xgfontboard(xgid, rotation) {
    const xgboard = new XgFontBoard(xgid, rotation);
    const board = xgboard.get_xgfontboard();
    document.getElementById('xgfontboard').textContent = board;
  }

  //Textボードを生成
  make_txtboard(xgid, rotation) {
    const txtboard = new TextBoard(xgid, rotation);
    const board = txtboard.get_txtboard();
    document.getElementById('txtboard').textContent = board;
  }

  //html2canvasコマンドでHTML画像を一つのpng画像にまとめる
  draw_canvas() {
    html2canvas(document.getElementById('bgboard'), {scale:1.0}).then((canvas) => {
      //imgタグのsrcの中に、html2canvasがレンダリングした画像を登録する。
      const imgData = canvas.toDataURL();
      document.getElementById('boardone').src = imgData;
      document.getElementById('downloadimg').href = imgData; //ダウンロードリンクも画像にしておく
    });
  }

  gamemode_css(gamemode) {
    if (gamemode == "moneygame") {
      document.querySelectorAll('.money_mode').forEach(el => this.showEl(el));
      document.querySelectorAll('.match_mode').forEach(el => this.hideEl(el));
    }
    if (gamemode == "matchgame") {
      document.querySelectorAll('.money_mode').forEach(el => this.hideEl(el));
      document.querySelectorAll('.match_mode').forEach(el => this.showEl(el));
    }
  }

  get_boardtype() {
    const boardtype = document.querySelector("input[name='boardtype']:checked").value;
    return boardtype;
  }

  get_boardstyle() {
    const boardstyle = document.querySelector("input[name='boardstyle']:checked").value;
    return boardstyle;
  }

  get_imgpath(boardtype) {
    const imgpath = {bw: 'img/bw/', iti: 'img/iti/', gnu: 'img/gnu/'};
    return imgpath[boardtype];
  }

  isGithub() {
    return (location.host.indexOf("hinacoppy.github.io") >= 0);
  }

  reverse_xgid(xgid) {
    const flipTurn = tn => (parseInt(tn) * -1).toString();  //関数変数を定義

    const xg = xgid.split("=");
    const s = xg[1].split(":");
    const revpos = this.reverse_pos(s[0]);
    const cubeown = flipTurn(s[2]); //cube owner
    const turn = flipTurn(s[3]); //turn
    const xgidout = 'XGID='+revpos+':'+s[1]+':'+cubeown+':'+turn+':'+s[4]+':'+s[6]+':'+s[5]+':'+s[7]+':'+s[8]+':'+s[9];
    return xgidout;
  }

  reverse_pos(pos) {
    //関数変数を定義
    const isLowerCase = str => str === str.toLowerCase();
    const isUpperCase = str => str === str.toUpperCase();

    let posrevout = '';
    for(const c of pos.split('').reverse()) {
      let d = c;
      if (isLowerCase(c)) { d = c.toUpperCase(); }
      if (isUpperCase(c)) { d = c.toLowerCase(); }
      posrevout += d;
    }
    return posrevout;
  }

  //外部スクリプト(PHP)にPOSTするデータを組み立てる
  makeFormData(categoryid, probnum, xgid) {
    const postData = new FormData();
    postData.append('categoryid', categoryid);
    postData.append('probnum', probnum);
    postData.append('xgid', xgid);
    return postData;
  }

  async get_gnuanalysis_ajax(xgid, depth, num) {
    //fetchAPI通信により、gnubgによる解析結果を取得する
    document.getElementById("result").innerHTML = "<img src='img/loading.gif'>";

    const url = '/php/gnubg_ajax.php?g=' + xgid + '&d=' + depth + '&n=' + num; //local PHP script
    const result = await this.fetchApiGetText(url);
    document.getElementById("result").textContent = result;
    this.durty_analysis = false;
  }

  //fetchAPIにより、XGIDを取得する
  async ajax_select(categoryid, probnum) {
    const url = '/php/problemid2xgid_json.php';
    const formdata = this.makeFormData(categoryid, probnum, "");
    const jsondata = await this.fetchApiPostJson(url, formdata);
    document.getElementById('xgid').value = jsondata.xgid;
    document.getElementById('apply').click();
  }

  //fetchAPIにより、XGIDをUPSERTする
  async ajax_update(categoryid, probnum, xgid) {
    const url = '/php/updatedb_json.php';
    const formdata = this.makeFormData(categoryid, probnum, xgid);
    const jsondata = await this.fetchApiPostJson(url, formdata);
    document.getElementById('updateresult').textContent = jsondata.message;
  }

  async fetchApiPostJson(url, formdata) {
    //JSONデータをレスポンスする共通FetchAPI(POST method)
    const option = {
      method: "POST",
      body: formdata,
    }

    try {
      const response = await fetch(url, option);
      if (!response.ok) {
        throw new Error(url + `\n\n response status: ${response.status}`);
      }
      const result = await response.json();
      return result;
    } catch (error) {
      alert(error.message);
      console.error(error.message);
    }
  }

  async fetchApiGetText(url) {
    //テキストデータをレスポンスする共通FetchAPI(GET method)
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(url + `\n\n response status: ${response.status}`);
      }
      const result = await response.text();
      return result;
    } catch (error) {
      alert(error.message);
      console.error(error.message);
    }
  }

  async copyImageToClipboard(imageElement) {
    // canvas 要素を新規に生成して img 要素の画像データを書き込む
    const canvas = document.createElement('canvas');
    canvas.width = imageElement.width;
    canvas.height = imageElement.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(imageElement, 0, 0);

    canvas.toBlob(async (blob) => {
      try {
        const item = new ClipboardItem({ 'image/png': blob });
        await navigator.clipboard.write([item]);
      } catch (err) {
        console.error('コピーに失敗しました', err);
      }
    }, 'image/png');
  }

  async copyCanvasImageToClipboard(canvas) {
    canvas.toBlob(async (blob) => {
      try {
        const item = new ClipboardItem({ 'image/png': blob });
        await navigator.clipboard.write([item]);
      } catch (err) {
        console.error('コピーに失敗しました', err);
      }
    }, 'image/png');
  }

  format_svg(svg) {
    const work0 = new XMLSerializer().serializeToString(svg);
    const work1 = work0.replace(/></g, '>\n<').trim(); // 要素の開始タグと終了タグの間に改行を挿入
    const work2 = work1.replace(/<g/g, ' <g'); //インデントレベル=1
    const work3 = work2.replace(/<\/g/g, ' </g');
    const work4 = work3.replace(/<rect/g, '  <rect'); //インデントレベル=2
    const work5 = work4.replace(/<text/g, '  <text');
    const work6 = work5.replace(/<circle/g, '  <circle');
    const work7 = work6.replace(/<polygon/g, '  <polygon');
    const work8 = work7.replace(/<ellipse/g, '  <ellipse');
console.log(work8);
    return work8;
  }

  //イベントハンドラの定義
  setEventHandler() {
    //ゲームシチュエーションが変更されたときはxgidを編集
    document.getElementById('BgEditor').addEventListener('change', (e) => {
      if (e.target.id != "xgid") {
        const xgid = this.xgidout_wo_kumitate();
        document.getElementById('xgid').value = xgid;
        this.durty_analysis = this.durty_drawboard = true;
      }
    });

    //ボードエディタ上では右クリックを無効にする
    document.querySelectorAll('.boardeditor').forEach(el => {
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });
    });

    //[.area]がクリックされたとき
    document.querySelectorAll('.area').forEach(el => {
      const onAreaEvent = (e, which) => {
        const id = e.target.id;
        if (id === undefined) { return; }

        const pt = parseInt(id.substring(1, 3)); //id="p17r2" -> 17
        const num = parseInt(id.slice(-1)); //id="p07r2" -> 2
        const plusminus = this.get_checkercol(which);
        this.edit_position3(pt, num, plusminus);
      };
      el.addEventListener('click', (e) => onAreaEvent(e, 1)); //left click
      el.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        onAreaEvent(e, 3); //right click
      });
    });

    //Diceが変更されたとき、別画面のダイスを更新
    document.querySelectorAll('#dice1, #dice2, #dice3, #dice4').forEach(el => {
      el.addEventListener('change', (e) => {
        const changeddice = e.target.value;
        document.querySelectorAll('#dice1, #dice2, #dice3, #dice4').forEach(d => d.value = changeddice);
      });
    });

    //キューブオーナが変更されたときはキューブバリューを変更
    document.querySelectorAll('[name="cubeowner"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const cubeown = document.querySelector('[name="cubeowner"]:checked').value;
        const nextcube = cubeown == 0 ? 0 : 1; //center(=0)のときは 1(=2^0)、それ以外は 2(=2^1)
        const cubevalueEl = document.querySelector('[name="cubevalue"]');
        cubevalueEl.value = nextcube;
        cubevalueEl.dispatchEvent(new Event('change', { bubbles: true })); //changeイベントを発火しキューブを表示
      });
    });

    //キューブ状態が変更されたときはキューブを表示
    document.querySelectorAll('[name="cubevalue"], [name="crawford"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const cubeval  = document.querySelector('[name="cubevalue"]').value;
        const cubeown  = document.querySelector('[name="cubeowner"]:checked').value;
        const gamemode = document.querySelector('[name="gamemode"]:checked').value;
        const crawford = document.querySelector('[name="crawford"]:checked').value;
        this.cube_wo_hyoji(cubeown, cubeval, gamemode, crawford);
      });
    });

    //gamemodeが変更されたときは設定不可な項目を非表示に
    document.querySelectorAll('[name="gamemode"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const gamemode = document.querySelector('[name="gamemode"]:checked').value;
        this.gamemode_css(gamemode);
      });
    });

    //turnが変更されたとき
    document.querySelectorAll('[name="turn"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const turn = document.querySelector('[name="turn"]:checked').value;
        this.turn_ni_hanei(turn);
      });
    });

    //bearoff toが変更されたとき
    document.querySelectorAll('[name="rotation"]').forEach(el => {
      el.addEventListener('change', (e) => {
        this.rotation = document.querySelector('[name="rotation"]:checked').value; //広域変数を編集
        if (this.rotation == 'ccw') {
          document.querySelectorAll('.rotation_rev').forEach(el => this.showEl(el));
          document.querySelectorAll('.rotation_fwd').forEach(el => this.hideEl(el));
        } else {
          document.querySelectorAll('.rotation_fwd').forEach(el => this.showEl(el));
          document.querySelectorAll('.rotation_rev').forEach(el => this.hideEl(el));
        }
        this.durty_drawboard = true;
      });
    });

    //max cubeが変更されたときは倍率(キューブバリュー)を変更
    document.getElementById('maxcube').addEventListener('change', (e) => {
      const maxcube  = document.getElementById('maxcube').value;
      document.getElementById('maxcubeval').textContent = '(' + this.get_cubevaltext(maxcube) + ')';
    });

    //[Erase] ボタンがクリックされたとき
    document.getElementById('erase').addEventListener('click', (e) => {
      const xgidEl = document.getElementById('xgid');
      xgidEl.value = '';
      xgidEl.focus();
    });

    //[Apply to Editor] ボタンがクリックされたとき
    document.getElementById('apply').addEventListener('click', (e) => {
      const xgid = document.getElementById('xgid').value;
      this.gamen_ni_hanei(xgid);
      this.durty_analysis = this.durty_drawboard = true;
    });

    //[XGID to Clipboard] ボタンがクリックされたとき
    document.getElementById('xgid2clip').addEventListener('click', (e) => {
      if(!navigator.clipboard){
        alert("このブラウザは対応していません"); //httpsかlocalhostでないと動かない
        return;
      }
      const xgid = document.getElementById('xgid').value;
      navigator.clipboard.writeText(xgid);
    });

    //[Clear Board] ボタンがクリックされたとき
    document.getElementById('clearboard').addEventListener('click', (e) => {
      this.gamen_ni_hanei(false);
      this.durty_analysis = this.durty_drawboard = true;
    });

    //[Opening Position] ボタンがクリックされたとき
    document.getElementById('openingposition').addEventListener('click', (e) => {
      this.gamen_ni_hanei("XGID=-b----E-C---eE---c-e----B-:0:0:1:00:0:0:0:0:10");
      this.durty_analysis = this.durty_drawboard = true;
    });

    //[Reverse Turn] ボタンがクリックされたとき
    document.getElementById('reverseturn').addEventListener('click', (e) => {
      const revxgid = this.reverse_xgid(document.getElementById('xgid').value);
      this.gamen_ni_hanei(revxgid);
      this.durty_analysis = this.durty_drawboard = true;
    });

    //[Draw the Board] ボタンがクリックされたとき
    document.getElementById('drawboard').addEventListener('click', (e) => {
      const xgid = document.getElementById('xgid').value;
      const xg = new Xgid(xgid);
      if (!xg.isValid()) {
        if (!confirm("\nNot a valid XGID '" + xgid + "'\nDo you force execution?")) {
          return;
        }
      }

      document.getElementById("copied").textContent = "";
      document.querySelectorAll('#showimg, #showxgfont, #showtxtboard, #showsvgboard, #showcanvasboard').forEach(el => this.hideEl(el));

      const boardtype = this.get_boardtype();
      const boardstyle = this.get_boardstyle();
      switch(boardtype) {
        case 'xg':
          this.make_xgfontboard(xgid, this.rotation);
          this.showEl(document.getElementById('showxgfont'));
          if (this.isGithub()) {
            alert('Sorry, this feature is inactive.'); //githubで稼働しているときはXGfontでの表示は営業停止
            return;
          }
          break;
        case 'txt':
          this.make_txtboard(xgid, this.rotation);
          this.showEl(document.getElementById('showtxtboard'));
          break;
        case 'gnu':
        case 'bw':
        case 'iti':
          document.scrollingElement.scrollTop = 0; //html2canvas()で謎の空白が生じるのを防ぐため
          this.make_htmlboard(xgid, boardtype, this.rotation); //rotationは広域変数から取得
          this.showEl(document.getElementById('showimg'));
          break;
        case 'canvas':
          const canvas = document.querySelector("#canvasboard");
          const canvasboard = new CanvasBoard(xgid, boardstyle, this.rotation);
          canvasboard.make_canvasboard(canvas);
          this.showEl(document.getElementById('showcanvasboard'));
          break;
        case 'svg':
          const svg = document.querySelector("#svgboard");
          svg.innerHTML = ''; //[Draw the Board]を押した際にSVGを新しく作り直す
          const svgboard = new SvgBackgammonBoard(xgid, boardstyle, this.rotation);
          svgboard.make_svgboard(svg);
          this.showEl(document.getElementById('showsvgboard'));
          break;
        default:
          break;
      }
      this.boardwindow.show();
    });

    //[Copy XgFont Board] ボタンがクリックされたとき
    document.getElementById('copy-xgfontboard').addEventListener('click', (e) => {
      const xgfontboard = document.getElementById('xgfontboard').textContent;
      navigator.clipboard.writeText(xgfontboard);
      document.getElementById("copied").textContent = " Copied";
      return;
    });

    //[Copy Text Board] ボタンがクリックされたとき
    document.getElementById('copy-txtboard').addEventListener('click', (e) => {
      const txtboard = document.getElementById('txtboard').textContent;
      navigator.clipboard.writeText(txtboard);
      document.getElementById("copied").textContent = " Copied";
    });

    //[Copy Image] ボタンがクリックされたとき
    document.getElementById('copy-image').addEventListener('click', (e) => {
      const imgData = document.getElementById("boardone");
      this.copyImageToClipboard(imgData);
      document.getElementById("copied").textContent = " Copied";
    });

    //[Copy SVG Board] ボタンがクリックされたとき
    document.getElementById('copy-svg-board').addEventListener('click', (e) => {
      const svg = document.querySelector("#svgboard");
      const formattedSvg = this.format_svg(svg);
      navigator.clipboard.writeText(formattedSvg);
      document.getElementById("copied").textContent = " Copied";
    });

    //[Copy Canvas Board] ボタンがクリックされたとき
    document.getElementById('copy-canvas-board').addEventListener('click', (e) => {
      const canvas = document.querySelector("#canvasboard");
      this.copyCanvasImageToClipboard(canvas);
      document.getElementById("copied").textContent = " Copied";
    });

    //[Analyse] ボタンがクリックされたとき
    document.getElementById('analyse').addEventListener('click', (e) => {
      if (this.isGithub()) {
        alert('Sorry, this feature is inactive.'); //githubで稼働しているときはgnubgの解析機能は営業停止
        return;
      }
      if (this.durty_analysis) {
        const xgid = document.getElementById("xgid").value;
        const depth = document.querySelector("[name='depth']").value;
        const num = document.getElementById("numofresults").value;
        this.get_gnuanalysis_ajax(xgid, depth, num);
      }
      this.analysewindow.show();
      document.getElementById("copied-analy").textContent = "";
    });

    //[Copy Result] ボタンがクリックされたとき
    document.getElementById('copy-gnu-analysis').addEventListener('click', (e) => {
      const result = document.getElementById("result").textContent;
      navigator.clipboard.writeText(result);
      document.getElementById("copied-analy").textContent = " Copied";
    });

    //editorModeが変更されたとき
    document.querySelectorAll('[name="editorMode"]').forEach(el => {
      el.addEventListener('change', (e) => {
        const editormode = document.querySelector('[name="editorMode"]:checked').value;
        const checkerwindowEl = document.getElementById("checkerwindow");
        if (editormode == "onebutton") { this.showEl(checkerwindowEl); } else { this.hideEl(checkerwindowEl); }
      });
    });

    //[Select DB] ボタンがクリックされたとき
    document.getElementById('selectdb').addEventListener('click', (e) => {
      const categoryid = document.getElementById("categoryid").value;
      const probnum    = document.getElementById("probnum").value;
      this.ajax_select(categoryid, probnum);
    });

    //[Update DB] ボタンがクリックされたとき
    document.getElementById('updatedb').addEventListener('click', (e) => {
      const categoryid = document.getElementById("categoryid").value;
      const probnum    = document.getElementById("probnum").value;
      const xgid       = document.getElementById('xgid').value;
      this.ajax_update(categoryid, probnum, xgid);
    });

  }

  parseQuery() {
    const xgid = location.search ? location.search.substring(1) //行頭の ? を捨てる
                                 : "XGID=--------------------------:0:0:1:00:0:0:0:0:10";
    document.getElementById('xgid').value = xgid;
    this.gamen_ni_hanei(xgid);
    this.durty_analysis = this.durty_drawboard = true;
  }

}
