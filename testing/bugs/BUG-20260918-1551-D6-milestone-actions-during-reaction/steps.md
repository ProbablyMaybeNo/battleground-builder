# Minimal reproduction — BUG-20260918-1551 (D6)

**Repro rate:** 1/1 observed live (Rest / recover). The formal 3× repeat required by the QA process is
**outstanding** unless stated otherwise above.

## Setup

A whole-team battle with reactions enabled (Configure reactions → "1 per unit / round", After enemy movement on) and two opposing teams within reaction range.

## Steps

1. Move an acting unit so that an enemy reaction window opens ("REACTION / n OF m … Other actions are waiting.").
2. Select an acting-team unit in Active unit and open **Resource operations and recovery**.
3. **Rest / recover** is enabled. Press it. The event "recover processed." is logged while the reaction window stays open.
