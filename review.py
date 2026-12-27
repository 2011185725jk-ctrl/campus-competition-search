"""Interactive, offline, maintainer-only import after manual verification."""
import argparse
import json
from pathlib import Path

from teams import validate

def main():
    parser=argparse.ArgumentParser(description='录入已核对身份、来源、奖项、授权的投稿')
    parser.add_argument('issue',type=int)
    args=parser.parse_args()
    print('只粘贴已复核的投稿 JSON，空行结束。')
    lines=[]
    while True:
        line=input()
        if not line.strip():break
        lines.append(line)
    item=json.loads('\n'.join(lines))
    if not isinstance(item,dict) or 'issue' in item:raise ValueError('只接受投稿页生成的字段')
    item['issue']=args.issue
    validate(item)
    print(json.dumps(item,ensure_ascii=False,indent=2))
    if input('已核验身份、权限、来源、奖项、材料类型及隐私？输入 确认收录 写入本地：')!='确认收录':return
    root=Path(__file__).resolve().parent/'approved'
    root.mkdir(exist_ok=True)
    with (root/f'{args.issue}.json').open('x',encoding='utf8') as target:
        json.dump(item,target,ensure_ascii=False,indent=2)
        target.write('\n')
    print('现在可以运行 python -B build.py 和 python -B check.py 预览，尚未推送。')

if __name__=='__main__':main()
