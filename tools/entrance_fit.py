"""Reproduce the local survey fit for the untagged apartment block model.

Alternative walls of one building share a normalising term. Each building
has total weight one. Evaluation partitions 510 m geographic cells, never
separating individual doors from their building. This is cross-validation of
the side scoring rule on mapped homes, not an audit of unlabelled homes.
"""
import json
import subprocess
import numpy as np
from scipy.optimize import minimize

homes=json.loads(subprocess.check_output(['node','tools/entrance_sample.mjs']))
features=np.array([v[0] for *_,group in homes for v in group],float)
target=np.array([v[1] for *_,group in homes for v in group],float)
counts=np.array([len(group) for *_,group in homes])
start=np.cumsum(np.r_[0,counts[:-1]])
group=np.repeat(np.arange(len(homes)),counts)
weights=target/np.add.reduceat(target,start)[group]
folds=np.array([(int(np.floor(x/510))*13+int(np.floor(z/510))*7)%5 for _,x,z,*_ in homes])

def estimate(mask):
    def objective(beta):
        score=features@beta
        numerator=np.exp(score)
        total=np.add.reduceat(numerator,start)
        loss=np.log(total)[mask].sum()-((score*weights)*mask[group]).sum()+.9*beta@beta
        gradient=((numerator/total[group]-weights)*mask[group])@features+1.8*beta
        return loss,gradient
    result=minimize(objective,np.zeros(features.shape[1]),jac=True,method='BFGS')
    assert result.success or np.linalg.norm(result.jac)<1e-4
    return result.x

def evaluate(pred):
    best=np.array([i+np.argmax(pred[i:i+n]) for i,n in zip(start,counts)])
    success=int((target[best]>0).sum())
    return f'{success}/{len(homes)} ({success/len(homes):.1%})'

scores=np.zeros(len(weights))
for index in range(5):
    train=folds!=index
    heldout=~train[group]
    scores[heldout]=features[heldout]@estimate(train)
print('Most likely wall has at least one door',evaluate(scores))
print('Longest wall only',evaluate(features[:,0]))
print('Coefficients for src/door-sides.js',estimate(np.ones(len(homes),bool)).round(2).tolist())
