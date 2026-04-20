import json
import os
import pathlib
import typing
import uuid

import numpy
import scipy.spatial
import sklearn.datasets
import sklearn.decomposition
import sklearn.pipeline
import sklearn.preprocessing
import IPython.display

def inject(
    text : str,
    **kwargs : str
) -> str:

    for key, value in kwargs.items():

        text = text.replace('{' + key + '}', value)

    return text

class KMeans(object):

    k = 5
    seed = 44

    margin = 0.075

    style = 'style.css'
    script = 'script.js'
    template = 'template.html'

    def __init__(
        self
    ) -> None:

        pipeline = sklearn.pipeline.Pipeline([
            ('scaler', sklearn.preprocessing.StandardScaler()),
            ('pca', sklearn.decomposition.PCA(2))
        ])

        self.X = pipeline.fit_transform(sklearn.datasets.load_wine(return_X_y = True)[0])

        self.steps = self.build()

    def build(
        self
    ) -> typing.List[typing.Dict[str, typing.Union[typing.List[typing.Union[int, float]], str]]]:
        
        steps = []

        centroids = numpy.random.RandomState(self.seed).uniform(
            low = [self.X[:, 0].min(), self.X[:, 1].min()],
            high = [self.X[:, 0].max(), self.X[:, 1].max()],
            size = (self.k, 2)
        )

        def state(
            labels : numpy.ndarray,
            centroids : numpy.ndarray,
            phase : str
        ) -> typing.Dict[str, typing.Union[typing.List[typing.Union[int, float]], str]]:
            
            return {'labels' : labels.tolist(), 'centroids' : centroids.tolist(), 'phase' : phase}

        steps.append(state(numpy.full(len(self.X), -1, dtype = int), centroids, 'initialised'))

        for _ in range(100):

            labels = typing.cast(numpy.ndarray, scipy.spatial.distance.cdist(self.X, centroids).argmin(axis = 1))

            steps.append(state(labels = labels, centroids = centroids, phase = 'assigned'))
            
            points = numpy.array([self.X[labels == i].mean(axis = 0) if numpy.any(labels == i) else centroids[i] for i in range(self.k)])
            converged = numpy.allclose(centroids, points)

            steps.append(state(labels = labels, centroids = points, phase = 'converged' if converged else 'update'))
            
            if converged:
            
                break

            centroids = points

        return steps

    def show(
        self
    ) -> None:

        base = pathlib.Path(__file__).parent
        uid = uuid.uuid4().hex[:8]
        
        x_min, x_max = float(self.X[:, 0].min()), float(self.X[:, 0].max())
        y_min, y_max = float(self.X[:, 1].min()), float(self.X[:, 1].max())
        x_margin, y_margin = (x_max - x_min) * self.margin, (y_max - y_min) * self.margin
        
        style = inject(
            text = pathlib.Path(os.path.join(base, self.style)).read_text('utf-8'),
            uid = uid
        )
        
        script = inject(
            text = pathlib.Path(os.path.join(base, self.script)).read_text('utf-8'),
            uid = uid,
            json_X = json.dumps(self.X.tolist()),
            json_steps = json.dumps(self.steps),
            json_bbox = json.dumps({
                'x_min' : x_min - x_margin, 'x_max' : x_max + x_margin,
                'y_min' : y_min - y_margin, 'y_max' : y_max + y_margin,
            })
        )
        
        html = inject(
            text = pathlib.Path(os.path.join(base, self.template)).read_text(encoding = 'utf-8'),
            uid = uid,
            style = style,
            script = script
        )
        
        IPython.display.display(IPython.display.HTML(html))

__all__ = ['KMeans']
