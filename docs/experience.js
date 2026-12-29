/* Private by default. Never read a notice, search query, exercise answer, URL or identity. */
(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const form = by('experience');
  const targets = [['round', 'lookup'], ['deep', 'pair'], ['extract', 'dates']];
  const target = targets.find(([id]) => by(id));
  if (!form || !target) return;
  const [id, initial] = target;
  const parent = id === 'deep' ? document.querySelector('.practice .local') : by(id);
  if (!parent) return;
  if (id === 'extract') parent.append(form);
  else parent.after(form);
  const relay = by('expRelay');
  // The optional prompt uses a fixed exercise. Never copy from the notice field.
  const practice = by('skillPractice');
  if (id !== 'round' && practice) {
    form.before(practice);
    const isCalendar = id === 'extract';
    const quiz = {
      vision: '召回率从 80% 到 95%，能写“提升了 15%”吗？',
      survey: '图书馆门口的 92 份有效问卷里有 69 人支持，能说全校 75% 的同学支持吗？',
      venture: '32 家商户有意向，另有 8 家付费试用。两份名单的重合情况未知，能写付费转化率 25% 吗？',
      model: '用前三年的用电量预测明年，随机打乱日期再测试合适吗？',
      design: '预告片显示 2 万次播放，可以写成有 2 万名观众到场吗？'
    };
    let questionVersion = 0;
    function prepare() {
      const selected = document.querySelector('.practice .pickers [aria-pressed=true]')?.dataset.choice;
      const text = isCalendar ? '队员要在周三前交给学院，学院周五前完成校级推荐。队员应当按哪一个期限准备？请让我说清谁向谁交件。' :
        (Object.hasOwn(quiz, selected) ? quiz[selected] : '');
      questionVersion++;
      practice.hidden = !text;
      practice.open = false;
      by('drillStatus').textContent = '';
      by('skillTitle').textContent = isCalendar ? '用 Codex 练一问，分清交稿和推荐' : '继续用 Codex 练这道题';
      by('skillDraft').textContent = '$write-competition-application 用这道虚构题做一次备赛练习。' + text +
        ' 先只问我一个问题，等我回答后再指出遗漏的条件。不要编造事实，不用联网。';
    }
    if (!isCalendar) {
      document.querySelectorAll('.practice .pickers button').forEach(b=>b.addEventListener('click', prepare));
      window.addEventListener('hashchange', prepare);
    }
    prepare();
    by('copyDrill').onclick = async () => {
      const stamp = questionVersion;
      const source = by('skillDraft');
      try {
        await navigator.clipboard.writeText(source.textContent);
        if (questionVersion === stamp) by('drillStatus').textContent = '指令已复制';
      } catch {
        if (questionVersion !== stamp) return;
        by('drillStatus').textContent = '请手动复制上面的指令';
        const range = document.createRange(), sel = window.getSelection();
        if (sel) {range.selectNodeContents(source);sel.removeAllRanges();sel.addRange(range);}
      }
    };
  }
  const event = by('expContest'), task = by('expStep'), note = by('expWords');
  const status = by('expStatus'), copy = by('expCopy'), manual = by('expManual');
  const publicLink = by('expLink'), site = publicLink.href;
  const skill = 'https://github.com/2011185725jk-ctrl/write-competition-application/issues/new?template=feedback.yml';
  let revision = 0;
  function review() {
    revision++;
    const message = note.value.trim();
    // Warn about common accidental pastes. This cannot detect all personal information.
    const risky = /[@＠]|(?:https?:\/\/|www\.)|(?:[0-9０-９][\s-]*){7}|(?:微信|邮箱|姓名|学号|电话)[：:]/i.test(message);
    status.textContent = risky ? '请先删掉联系方式、长号码或链接，只写使用感受。' : '';
    copy.disabled = !message || risky;
    manual.hidden = true;
    manual.value = '';
    publicLink.href = ['web', 'skill'].includes(task.value) ? skill : site;
  }
  function clear() {
    event.selectedIndex = 0;
    task.value = initial;
    note.value = '';
    relay.checked = false;
    review();
  }
  note.addEventListener('input', review);
  event.addEventListener('change', review);
  relay.addEventListener('change', review);
  task.addEventListener('change', review);
  by('expClear').onclick = () => {clear(); note.focus();};
  copy.onclick = async () => {
    review();
    if (copy.disabled) return;
    const stamp = revision;
    const fields = [event.value, task.selectedOptions[0].text].filter(Boolean);
    const scope = relay.checked ? '可匿名转给赛寻维护者改进工具，请勿公开。' : '只给你看，请勿转发。';
    const line = '【' + fields.join(' · ') + '】' + note.value.trim().replace(/\s+/g, ' ') + '\n' + scope;
    try {
      await navigator.clipboard.writeText(line);
      if (stamp === revision) status.textContent = '已复制，尚未发送。可以粘贴给邀请你试用的同学或老师。';
    } catch {
      if (stamp !== revision) return;
      manual.hidden = false;
      manual.value = line;
      manual.focus();
      manual.select();
      status.textContent = '浏览器限制了复制，请手动复制下方这句话。';
    }
  };
  clear();
  // Browsers may restore textarea contents when going back. Keep no old drafts.
  window.addEventListener('pagehide', clear);
  form.hidden = false;
})();
