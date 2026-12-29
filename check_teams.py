"""End-to-end build and withdrawal checks, using synthetic records outside the site."""
from pathlib import Path
import html,json,subprocess,tempfile,sys,shutil
import teams

root=Path(__file__).resolve().parent
sample=dict(issue=123,credit='示例团队 · 演示用',title='校园旧书流转，怎样少走一段路？',year='2025',
            school='示例大学',event='虚构竞赛 · 演示组',award='演示奖项 · 非真实投稿',
            kind='商业计划书全文',summary='虚构示例，仅测试署名排版。',
            source='https://project.example.org/intro',proof='https://contest.example.org/winners',consent=teams.CONSENT)

def test():
    teams.validate(sample)
    teams.validate({**sample,'credit':'Anonymous team','consent':teams.CONSENT_EN})
    try:teams.validate({**sample,'consent':teams.CONSENT_EN[:60]})
    except ValueError:pass
    else:raise AssertionError('incomplete permission')
    for k,v in [('credit','example@example.org'),('issue',True),('consent',''),('title','</script>'),
                ('summary','138 0013 8000'),('source','http://open.org/'),
                ('proof','https://127.0.0.1/'),('source','https://site.org/a.pdf'),
                ('proof','https://site.org/file?key=123'),('source','https://account@site.org/'),
                ('award','<img>'),('credit','１２３４５６７８９０'),('kind','报名原件')]:
        try: teams.validate({**sample,k:v})
        except ValueError:continue
        raise AssertionError(k)
    with tempfile.TemporaryDirectory() as folder:
        dst=Path(folder)
        for ext in ('*.py','*.html','*.json'):
            for f in root.glob(ext):shutil.copyfile(f,dst/f.name)
        # The offline copy uses exactly the project's own assets and QR license.
        for rel in ('LICENSE','docs/style.css','docs/journal.css','docs/dates.css',
                    'docs/dates.js','docs/vendor/qrcode-1.4.4.js','docs/vendor/qrcode-LICENSE.txt'):
            (dst/rel).parent.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(root/rel,dst/rel)
        (dst/'approved').mkdir()
        source=dst/'approved/123.json'
        source.write_text(json.dumps(sample,ensure_ascii=False),'utf8')
        def output(name):return (dst/'docs'/name).read_text('utf8')
        def run():subprocess.run([sys.executable,'-B','build.py'],cwd=dst,check=True)
        run()
        assert all(sample['credit'] in output(f) for f in ['teams/index.html','catalog.json','team-123/index.html'])
        assert 'team-123/' in output('sitemap.xml')
        assert sample['credit'] not in output('deadlines/pocket.html')
        assert 'id="poster"' in output('team-123/index.html')
        source.unlink()
        run()
        assert 'noindex' in output('team-123/index.html')
        assert 'team-123/' not in output('sitemap.xml')
        assert all(sample['credit'] not in output(f) for f in ['teams/index.html','catalog.json','team-123/index.html'])
        print('Passed: consent, attribution, search, withdrawal and metadata')
if __name__=='__main__':test()
