# Kafka — Documentation des événements

## Topics

### `login.failed`
**Producer** : Auth Service  
**Consumer** : Threat Detection Service  
**Déclencheur** : Chaque tentative de connexion échouée

```json
{
  "event": "login.failed",
  "userId": "42",
  "username": "admin",
  "ipAddress": "10.10.10.99",
  "attemptCount": 4,
  "timestamp": "2025-05-14T10:23:00.000Z"
}
```

---

### `threat.detected`
**Producer** : Threat Detection Service  
**Consumer** : Alert Service  
**Déclencheur** : Règle de détection déclenchée

```json
{
  "event": "threat.detected",
  "incidentId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "type": "brute_force",
  "sourceIp": "10.10.10.99",
  "userId": "42",
  "description": "5 failed login attempts in 58 seconds from 10.10.10.99",
  "severity": "high",
  "timestamp": "2025-05-14T10:23:05.000Z"
}
```

Types possibles : `brute_force` | `suspicious_ip` | `phishing` | `privilege`

---

### `alert.created`
**Producer** : Alert Service  
**Consumer** : Report Service  
**Déclencheur** : Nouvelle alerte créée

```json
{
  "event": "alert.created",
  "alertId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "incidentId": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "severity": "high",
  "type": "brute_force",
  "title": "Brute Force Attack Detected",
  "timestamp": "2025-05-14T10:23:06.000Z"
}
```

---

## Scénario métier complet

```
[10:23:00] admin@10.10.10.99 → login fail #1  →  login.failed {count:1}
[10:23:01] admin@10.10.10.99 → login fail #2  →  login.failed {count:2}
[10:23:02] admin@10.10.10.99 → login fail #3  →  login.failed {count:3}
[10:23:03] admin@10.10.10.99 → login fail #4  →  login.failed {count:4}
[10:23:04] admin@10.10.10.99 → login fail #5  →  login.failed {count:5}
                                                         │
                                              Threat Service detects:
                                              5 fails in 4s → BRUTE FORCE
                                                         │
                                                  threat.detected
                                                  {type: brute_force, severity: high}
                                                         │
                                              Alert Service creates:
                                              HIGH alert, status=OPEN
                                                         │
                                                   alert.created
                                                         │
                                              Report Service updates:
                                              daily_2025-05-14.brute_force++
                                              daily_2025-05-14.high++
```
