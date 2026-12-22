"""Rule editor compatibility and dry runs with synthetic buildings."""
from datetime import datetime
from types import SimpleNamespace as NS
from unittest.mock import AsyncMock, Mock

import voluptuous as vol

from test_controller import lc


def test():
    now=datetime(2026,1,5,1,30)
    dark=dict(entity="sensor.illuminance",attr="",op="<",value="40")
    motion=dict(entity="binary_sensor.moving",attr="",op="=",value="on")
    guest=dict(entity="input_boolean.visitor",attr="",op="=",value="on")
    sun=dict(entity="sun.synthetic",attr="elevation",op="<",value="0")
    day=dict(entity="input_select.plan",attr="",op="=",value="Day")
    states={item["entity"]:NS(state=value,attributes={}) for item,value in
            [(dark,"20"),(motion,"on"),(guest,"off"),(sun,"below_horizon"),(day,"Night")]}
    states[sun["entity"]].attributes["elevation"]=-10
    states.update({f"light.sample_{i}":NS(state="off",attributes={}) for i in range(500)})
    basic=dict(name="First",priority=60,action="level",level=30,kelvin=2700,start="23:00",
               end="03:00",days=[6],join="all",conditions=[dark])
    nested=dict(basic,when=motion,conditions=[dark,dict(join="any",conditions=[guest,sun])],
                **{"except":[dict(join="all",conditions=[day,motion])]})
    zone=lc.ZONE(dict(name="Gallery",lights=[f"light.sample_{n}" for n in range(5)],
        presence="",lux="",away="",cover="",climate="",scenes=[],share=False,
        auto=False,trial=True,schedule=True,night=False,level=80,low=5,threshold=100,delay=15,
        rules=[nested,dict(basic,name="Second",start="01:00",end="02:00",days=[0],level=75),
               dict(basic,name="Later",start="03:00",end="05:00",days=[0]),
               dict(basic,name="Disabled",disabled=True),dict(basic,name="Other",action="brightness")]))
    rules=zone["rules"]
    assert rules[0]==nested and lc.ZONE(dict(zone,rules=[basic]))["rules"]==[basic]
    assert lc.engine.rule_at(rules,states.get,now)["name"]=="First"
    def status():
        return lc.builder.status(nested,now,lambda c:lc.engine.matches(c,states.get))
    assert status()=="match"
    states[motion["entity"]].attributes["restored"]=True
    assert status()=="missing"
    del states[motion["entity"]].attributes["restored"]
    states[day["entity"]].state="Day"
    assert status()=="except" and lc.engine.rule_at(rules,states.get,now)["name"]=="Second"
    states[day["entity"]].state="unknown"
    assert status()=="missing" and lc.engine.rule_at(rules,states.get,now)["action"]=="block"
    states[motion["entity"]].state="off"
    assert status()=="trigger"
    states[motion["entity"]].state="on"
    states[day["entity"]].state="Night"
    states[sun["entity"]].attributes.clear()
    assert status()=="missing"
    states[guest["entity"]].state="on"
    assert status()=="match"
    states[dark["entity"]].state="50"
    assert status()=="conditions"
    states[dark["entity"]].state="20"
    assert lc.builder.status(nested,now.replace(hour=3),lambda c:True)=="time"
    assert lc.builder.status(nested,now.replace(day=6),lambda c:True)=="day"
    assert lc.builder.status(rules[3],now,lambda c:True)=="disabled"
    tree=[motion]
    for _ in range(4):
        tree=[dict(join="all",conditions=tree)]
    for invalid in [dict(conditions=tree),dict(conditions=[motion]*33),
                    {"except":[dict(join="any",conditions=[])]},dict(disabled=1),
                    dict(when=dict(motion,entity="wrong")),dict(when=dict(motion,op="contains"))]:
        try:
            lc.ZONE(dict(zone,rules=[dict(nested,**invalid)]))
        except vol.Invalid:
            continue
        raise AssertionError(invalid)

    conn,service=Mock(),AsyncMock()
    entry=NS(options={"zones":[zone]})
    hass=NS(states=states,services=NS(async_call=service))
    c=lc.Controller(hass,entry)
    hass.data={lc.DOMAIN:c}
    assert {motion["entity"],guest["entity"],sun["entity"],day["entity"],dark["entity"]}==c.rule_inputs
    c.schedule=Mock()
    c.inputs_changed(NS(data=dict(entity_id=sun["entity"],old_state=states[sun["entity"]],
                                  new_state=states[sun["entity"]])))
    c.schedule.assert_called_once_with(0)
    before=repr(c.runtime),repr(entry.options),repr(c.stats)
    lc.preview(hass,conn,dict(id=1,zone=zone,weekday=0,time="01:30"))
    preview=conn.send_result.call_args.args[1]
    assert preview["level"]==30
    report=preview["rules"]
    assert report["statuses"]==["match","match","time","disabled","match"]
    assert report["conflicts"]==[dict(first=0,second=1,field="power",preferred=0,tie=True,active=True)]
    lc.preview(hass,conn,dict(id=2,zone=zone,weekday=0,time="01:30",assume={dark["entity"]:"150"}))
    changed=conn.send_result.call_args.args[1]
    assert changed["assumed"]==1 and changed["rules"]["statuses"][0]=="conditions"
    assert not changed["level"] and states[dark["entity"]].state=="20"
    lc.preview(hass,conn,dict(id=3,zone=zone,assume={"sensor.unrelated":"42"}))
    assert conn.send_error.call_args.args[1]=="assume"
    assert before==(repr(c.runtime),repr(entry.options),repr(c.stats))
    service.assert_not_called()
    many=[dict(basic,priority=i) for i in range(50)]
    report=lc.builder.report(many,["time"]*50)
    assert report["total"]==1225 and len(report["conflicts"])==60
    assert report["conflicts"][0]["preferred"]==1 and not report["conflicts"][0]["active"]
    assert not lc.builder.report([basic,dict(basic,start="03:00",end="04:00",days=[0])],["time"]*2)["total"]
    entry.options["zones"]=[dict(zone,name=f"Level {i//50} Area {i}",
        lights=[f"light.sample_{i*2}",f"light.sample_{i*2+1}"]) for i in range(250)]
    large=lc.Controller(hass,entry)
    assert len(large.light_index)==500 and len(large.rule_inputs)==5
    for z,r in zip(large.zones,large.runtime):
        assert lc.engine.evaluate(z,r,{},states.get,now,30)[0]==30
    print("Builder nesting, exceptions, stable ties, weekly conflicts and 250 simulated zones passed")


if __name__=="__main__":
    test()
