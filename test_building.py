"""Synthetic load and behavior checks. No devices or network required."""
import asyncio
from datetime import datetime, timedelta
from time import perf_counter
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

from test_controller import lc


def fixture(value):
    return NS(state=value,attributes={"supported_color_modes":["brightness"]})


async def run():
    rule=dict(name="Office",priority=20,start="08:00",end="18:00",days=[0,1,2,3,4],
              join="all",action="level",level=70,kelvin=3500,conditions=[])
    z=lc.ZONE(dict(name="A",lights=["light.a"],presence="",lux="",cover="",climate="",
                   away="",auto=False,share=False,trial=True,schedule=True,rules=[rule],
                   threshold=120,level=80,night=True,low=5,delay=5,scenes=[]))
    states={"light.a":fixture("off")}
    call=AsyncMock()
    hass=NS(states=states,services=NS(async_call=call),config=NS(components=set()))
    c=lc.Controller(hass,NS(options={"zones":[z]}))
    r={}
    now=datetime(2026,1,5,7,59,58)
    daylight=dict(z,adaptive=True,schedule=False,presence="binary_sensor.room",rules=[],
                  lux="sensor.reading",minDim=25,maxStep=3,interval=60,targetLux=300,
                  band=20,warm=2800,cool=4000)
    states.update({"sensor.reading":fixture("25"),"binary_sensor.room":fixture("on")})
    noon=now.replace(hour=12,minute=0)
    control={"owned":["light.a"],"slot":(now.date(),11,3,"Normal"),"level":40,
             "kelvin":3000,"last_adjust":101,"last_rule":("Normal",None,None,None,None)}
    def adjust(clock):
        return lc.engine.evaluate(daylight,control,{},states.get,noon,clock)
    assert adjust(150)[:2]==(40,4000)
    assert adjust(161)[:2]==(43,4000)
    states["sensor.reading"].state="550"
    control["level"]=26
    assert adjust(180)[:2]==(25,4000)
    states["sensor.reading"].state="310"
    assert adjust(200)[:2]==(26,4000)
    states["sensor.reading"].state="unavailable"
    assert adjust(210)[0] is None
    async def tick(t):
        await c.process(z,r,now+timedelta(seconds=t),100+t)
    await tick(0)
    assert not r.get("owned")
    await tick(2)
    assert r["level"]==70 and r["priority"]=="Zeitprogramm"
    assert lc.engine.detail(z,r,states.get)["presence"] is None
    states["light.a"].state="unavailable"
    await tick(3)
    await tick(9)
    states["light.a"].state="off"
    await tick(13)
    report=lc.insights.report(c.stats,z,now,True)
    a=report["availability_week"]
    assert (a["interruptions"],a["offline"],a["observed"])==(1,10,13)
    assert a["last_loss"]["entities"]==["light.a"] and a["last_loss"]["signal"] is None
    assert report["comparison_week"]["excluded"]==10
    await tick(36002)
    assert r["reason"]=="Nachlauf"
    await tick(36007)
    assert r["level"]==0
    z["rules"].append(dict(rule,action="release",priority=100,name="Close"))
    r.update(owned=["light.a"],level=70)
    await tick(86402)
    assert r["level"]==0 and r["priority"]=="Regel"
    z.update(auto=True,trial=False)
    r.clear()
    states["light.a"].state="on"
    await tick(86403)
    call.assert_not_called()
    z["rules"].pop()
    r.update(hold="Manuell",pause=100000)
    await tick(86404)
    assert r["priority"]=="Manuell"
    call.assert_not_called()

    zones=[]
    for i in range(250):
        pair=[f"light.l{i}_{j}" for j in range(2)]
        states.update({eid:fixture("off") for eid in pair})
        zones.append(dict(z,name=f"Z{i}",lights=pair,trial=True,auto=False))
    c=lc.Controller(hass,NS(options={"zones":zones}))
    hass.data={lc.DOMAIN:c}
    start=perf_counter()
    for _ in range(4):
        await c.tick(None)
    elapsed=(perf_counter()-start)*250
    conn=Mock()
    before=repr(c.stats)
    lc.preview(hass,conn,dict(id=2,zone=zones[0],weekday=0,time="12:30"))
    assert conn.send_result.call_args.args[1]["level"]==70
    lc.preview(hass,conn,dict(id=3,zone=zones[0],weekday=6,time="12:30"))
    assert conn.send_result.call_args.args[1]["level"] is None
    assert repr(c.stats)==before
    lc.save(hass,conn,dict(id=4,zones=[],revision="stale"))
    assert conn.send_error.call_args.args[1]=="stale"
    assert len(c.zones)==250
    lc.read(hass,conn,dict(id=1,view="overview"))
    data=conn.send_result.call_args.args[1]
    assert len(data["details"])==250 and not data["journal"] and not data["stats"]
    assert len(c.light_index)==500
    call.assert_not_called()
    print(f"Schedules, manual priority, outages, 250 zones / 500 simulated lights: {elapsed:.1f} ms/tick")


if __name__=="__main__":
    asyncio.run(run())
