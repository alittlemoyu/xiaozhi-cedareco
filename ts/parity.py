"""Run with Python 3.12+ and Node 24+. No save files are used."""
import json,sys,subprocess,os
if os.environ.get("PYTHONHASHSEED")!="0":
    sys.exit(subprocess.call([sys.executable,__file__],env=dict(os.environ,PYTHONHASHSEED="0")))
from pathlib import Path
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here.parent))
import engine as e
e.save_state=lambda s:None
e.load_state=lambda:e._STATE
node=subprocess.Popen(['node',here/'replay.mjs'],text=True,encoding='utf8',stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def compare(a,b,path=''):
    if a==b:return
    if isinstance(a,dict) and isinstance(b,dict) and a.keys()==b.keys():
        for k in a:compare(a[k],b[k],path+'/'+k)
    if isinstance(a,list) and isinstance(b,list) and len(a)==len(b):
        for i,v in enumerate(a):compare(v,b[i],path+'/'+str(i))
    i=next((i for i,(x,y) in enumerate(zip(str(a),str(b))) if x!=y),min(len(str(a)),len(str(b))))
    raise AssertionError((path,str(a)[max(i-25,0):i+65],str(b)[max(i-25,0):i+65]))
def step(op,*args):
    print(json.dumps([op,*args]),file=node.stdin,flush=True)
    r=None
    if op=='start':e._STATE=e.fresh_state(args[0])
    elif op=='reload':e._STATE=json.loads(json.dumps(e._STATE))
    elif op=='command':r=e.cmd(*args)
    elif op=='humanAction':r=e.human_action(e._STATE,*args)
    else:r=getattr(e,'api_'+op)(e._STATE,*args)
    try:compare(json.loads(json.dumps([e._STATE,r])),json.loads(node.stdout.readline()))
    except Exception:
        print(seed,e._STATE['turn'],op,str(args)[:50])
        raise
try:
    from scripts import verify_human_action as cases
    import contextlib, io, copy
    original=e.human_action
    successes=set()
    def checked(state,action,payload=None):
        snapshot=copy.deepcopy(state)
        e._migrate(snapshot)
        print(json.dumps(['start',snapshot]),file=node.stdin,flush=True)
        compare(snapshot,json.loads(node.stdout.readline())[0])
        print(json.dumps(['humanAction',action,payload]),file=node.stdin,flush=True)
        result=original(snapshot,action,payload)
        compare([snapshot,result],json.loads(node.stdout.readline()))
        if result['ok']:successes.add(action)
        return original(state,action,payload)
    e.human_action=checked
    with contextlib.redirect_stdout(io.StringIO()):
        cases.main()
    e.human_action=original
    assert successes==set(e._HUMAN_ACTIONS)
    print('OK human actions',len(successes))
    for seed in [12345,0,-7,4294967295]:
        step('start',seed)
        step('command','status;observe;trends')
        if seed:step('command','summon 水藻 50; summon 浮萍 20; summon 芦苇 15')
        for i in range(240):
            if i%19==0:step('reload')
            if i%30==0:
                for op in ['state','codex','annals','folio']:step(op)
                step('species',e._STATE['unlocked_species'][0])
                step('command','export story')
                step('command','folio;chronicle;encyclopedia;status;trends;gaze')
            if i%11==0:
                for action in e._HUMAN_ACTIONS:step('humanAction',action,dict(count=1,amount=2,stalks=1))
            if e._STATE['pending_choice']:step('command','choose 1')
            if seed and i%5==0:
                for name in list(e._STATE['unlocked_species']):
                    if e._STATE['populations'].get(name,0)<2:step('command','summon '+name+' 8')
                step('command','feed 2' if i%10 else 'clean')
            before=e._STATE['turn']
            step('command','wait 1')
            assert e._STATE['turn']==before+1,(i,e._STATE['turn'],e._STATE['pending_choice'])
        print('OK',seed,e._STATE['turn'])
finally:
    node.stdin.close()
    node.wait()






