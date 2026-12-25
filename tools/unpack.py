import json,sys
a=json.load(open(sys.argv[1]));s=a[0]['text'] if isinstance(a,list) else a
i=s.find('{') if s[0]!='"' else 0
d,_=json.JSONDecoder().raw_decode(s[i:])
if isinstance(d,str): d,_=json.JSONDecoder().raw_decode(d)
json.dump(d,open(sys.argv[2],'w'),ensure_ascii=False);print({k:len(v) for k,v in d.items()})
