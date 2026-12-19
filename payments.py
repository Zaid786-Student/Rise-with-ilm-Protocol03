"""Synthetic INR ledger. All times are simulated, in seconds from day one."""
from collections import defaultdict, deque
from math import log1p
from random import Random

DAY = 86400
CITIES = "Lucknow Delhi Mumbai Kolkata Pune Hyderabad Jaipur Bengaluru Chennai Kochi Surat Patna Noida Nagpur Indore".split()
FEATURES = ["Spend vs usual", "Payments / 5 min", "Unseen device", "Unseen city",
            "New recipient", "Night payment", "Recent senders", "Rapid outflow", "Payee reach"]


def generate(seed=31):
    r = Random(seed)
    users = [f"AC-{i:04}" for i in range(1000)]
    ledger = []
    for user in users:
        city = r.choice(CITIES)
        scale = r.randint(250, 3300)
        circle = r.sample([u for u in users if u != user], 6)
        for _ in range(50):
            fraud = r.random() < .016
            travel = r.random() < (.36 if fraud else .036)
            odd = r.random() < (.42 if fraud else .045)
            new = r.random() < (.86 if fraud else .20)
            device = user + ("-B" if r.random() < (.62 if fraud else .055) else "-A")
            amount = r.lognormvariate(0, .72) * scale
            if r.random() < (.67 if fraud else .035):
                amount *= r.uniform(4, 19)
            when = r.randrange(90) * DAY + r.randrange(0 if odd else 7, 6 if odd else 24)*3600 + r.randrange(3600)
            payee = r.choice(users if new else circle)
            if payee == user:
                payee = circle[0]
            if fraud and r.random() < .55:
                payee = "HUB-" + str(r.randrange(5))
            ledger.append((when, user, payee, round(amount), device,
                           r.choice(CITIES) if travel else city, r.choice(["UPI","UPI","IMPS","Card","NEFT"]), int(fraud)))
    # Two deliberate lookalikes for investigating false alarms. Both receive
    # four credits; one uses familiar credentials. Labels are simulation truth.
    for offset, user, target, label in [(0,"AC-0031","HUB-2",1),(1,"AC-0167","AC-0202",0)]:
        t = (78+offset)*DAY + 10*3600
        for i, amount in enumerate([40000,35000,50000,25000]):
            sender = f"AC-{520+i+offset*10:04}"
            ledger.append((t+i*120,sender,user,amount,sender+"-A","Delhi","IMPS",0))
        ledger.append((t+600,user,target,148000,user+("-C" if label else "-A"),"Mumbai","NEFT",label))
    for j in range(35):
        user = users[j+400]
        t = r.randrange(90)*DAY+r.randrange(85000)
        for i in range(6):
            ledger.append((t+i*40,user,"HUB-3",r.randint(300,4500),user+"-B","Delhi","UPI",int(j%4!=0)))
    ledger.sort(key=lambda row: row[0])
    return ledger


def features(ledger):
    history = defaultdict(lambda: dict(total=0, count=0, devices=set(), cities=set(),
                                      payees=set(), recent=deque(), incoming=deque(), senders=set()))
    rows = []
    for i,(t,user,target,amount,device,city,method,label) in enumerate(ledger):
        h, dest = history[user], history[target]
        active, credits = h["recent"], h["incoming"]
        while active and active[0] < t-300:
            active.popleft()
        while credits and credits[0][0] < t-3600:
            credits.popleft()
        mean = h["total"]/h["count"] if h["count"] else 1800
        inflow = sum(x[2] for x in credits)
        row = dict(id=f"FL-{i+1:05}", t=t, user=user, target=target, amount=amount,
                   device=device, city=city, method=method, label=label, mean=round(mean,2),
                   prior=h["count"], inflow=inflow, recent=len(active),
                   senders=len({x[1] for x in credits}), reach=len(dest["senders"]),
                   new_device=bool(h["count"] and device not in h["devices"]),
                   new_city=bool(h["count"] and city not in h["cities"]),
                   new_payee=bool(h["count"] and target not in h["payees"]))
        rows.append(row)
        # Update only after the feature snapshot. Labels never enter history.
        h["total"] += amount
        h["count"] += 1
        h["devices"].add(device)
        h["cities"].add(city)
        h["payees"].add(target)
        active.append(t)
        dest["incoming"].append((t,user,amount))
        dest["senders"].add(user)
    return rows


def vector(row):
    a, incoming = row["amount"], row["inflow"]
    return [log1p(a/row["mean"]), min(row["recent"],5), int(row["new_device"]),
            int(row["new_city"]), int(row["new_payee"]), int(row["t"]%DAY < 6*3600),
            min(row["senders"],5), min(1,a/incoming) if incoming else 0, log1p(row["reach"])]


if __name__ == "__main__":
    rows = features(generate())
    for split, start, end in [("train",0,60),("validation",60,75),("test",75,90)]:
        data = [x for x in rows if start*DAY <= x["t"] < end*DAY]
        print(split,len(data),"payments,",sum(x["label"] for x in data),"fraud labels")
