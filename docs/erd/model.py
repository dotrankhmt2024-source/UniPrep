"""Run with python docs/erd/model.py PATH_TO_BK_UNI_ERD_GENERATOR."""
from pathlib import Path
import sys
sys.path.insert(0, sys.argv[1])
import chen as c

out = Path(__file__).resolve().parents[2] / 'frontend/public/erd'
out.mkdir(exist_ok=True)
c.OX = c.OY = 0
fields = dict(line.split(':') for line in """USER:email role
REFRESH_TOKEN:issuedAt expiresAt
RESET_TOKEN:expiresAt usedAt
AUDIT_LOG:action status
COURSE:code title
COHORT:classCode semester
SECTION:title orderIndex
LESSON:title orderIndex
MATERIAL:title materialType
ENROLLMENT:status progressPercent
PROGRESS:viewCount status
QUIZ:title maxAttempts
QUESTION:points orderIndex
OPTION:content orderIndex
SUBMISSION:attemptNo score
ANSWER:answerText isCorrect
EVENT:eventType occurredAt
PREDICTION:riskScore riskLevel
INTERVENTION:channel outcome
MODEL:name version
AI_JOB:jobType status
NOTIFICATION:title isRead
ALERT_SETTING:scope isEnabled
TUTOR_SESSION:title model
TUTOR_STEP:turn seq
THREAD:title isLocked
POST:body isHidden""".splitlines())

def diagram(name, rows, links):
    c.nodes.clear()
    c.edges.clear()
    pos = {}
    for j, row in enumerate(rows):
        for i, entity in enumerate(row.split()):
            if entity == '-':
                continue
            x, y = pos[entity] = (185 + 460*i, 140 + 330*j)
            c.E(entity, x, y)
            a, b = fields[entity].split()
            c.A(entity, 'id', x-95, y-84, 'key')
            c.A(entity, a, x+98, y-84)
            c.A(entity, b, x+100, y+86)
    for line in links.split(','):
        parent, verb, child = line.split()
        x,y = pos[parent]
        u,v = pos[child]
        assert abs(x-u)+abs(y-v) in (330,460)
        c.R(verb, (x+u)/2, (y+v)/2)
        c.L(parent, verb, '1')
        c.L(child, verb, 'N')
    for ext, render in [('svg',c.svg), ('drawio',c.drawio)]:
        render(str(out/f'{name}.{ext}'), max(x for x,y in pos.values())+190,
               max(y for x,y in pos.values())+140, '')

diagram('overview', ['USER ENROLLMENT COURSE', 'EVENT PREDICTION QUIZ', '- INTERVENTION SUBMISSION'],
        'USER JOINS ENROLLMENT,COURSE ADMITS ENROLLMENT,USER GENERATES EVENT,ENROLLMENT HAS_RISK PREDICTION,COURSE OFFERS QUIZ,PREDICTION GUIDES INTERVENTION,QUIZ RECEIVES SUBMISSION')
diagram('0', ['REFRESH_TOKEN USER RESET_TOKEN','- AUDIT_LOG -'],
        'USER HOLDS REFRESH_TOKEN,USER REQUESTS RESET_TOKEN,USER PERFORMS AUDIT_LOG')
diagram('1', ['USER COURSE COHORT','MATERIAL LESSON SECTION','- PROGRESS ENROLLMENT'],
        'USER OWNS COURSE,COURSE HAS_CLASS COHORT,COURSE CONTAINS LESSON,LESSON PROVIDES MATERIAL,SECTION GROUPS LESSON,ENROLLMENT TRACKS PROGRESS,LESSON HAS_LOG PROGRESS')
diagram('2', ['COURSE QUIZ QUESTION','USER SUBMISSION ANSWER','- ENROLLMENT -'],
        'COURSE OFFERS QUIZ,QUIZ CONTAINS QUESTION,USER SENDS SUBMISSION,QUIZ RECEIVES SUBMISSION,SUBMISSION INCLUDES ANSWER,QUESTION HAS_ANSWER ANSWER,ENROLLMENT RECORDS SUBMISSION')
diagram('3', ['MODEL AI_JOB COURSE','INTERVENTION PREDICTION ENROLLMENT','TUTOR_STEP TUTOR_SESSION USER'],
        'MODEL POWERS AI_JOB,COURSE SCOPES AI_JOB,AI_JOB PRODUCES PREDICTION,ENROLLMENT HAS_RISK PREDICTION,PREDICTION GUIDES INTERVENTION,USER JOINS ENROLLMENT,USER STARTS TUTOR_SESSION,TUTOR_SESSION LOGS TUTOR_STEP')
diagram('4', ['AUDIT_LOG USER NOTIFICATION','COURSE ALERT_SETTING -'],
        'USER PERFORMS AUDIT_LOG,USER GETS NOTIFICATION,USER UPDATES ALERT_SETTING,COURSE CONFIGURES ALERT_SETTING')


