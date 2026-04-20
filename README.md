# visualiser

A Jupyter notebook library to visualise the k-means algorithm step by step with an interactive animation.

## Usage

Ensure you have [Python](https://www.python.org/) installed.
Clone this repository and install the dependencies using [uv](https://docs.astral.sh/uv/) or [pip](https://pypi.org/project/pip/).

```bash
git clone https://github.com/mahhie393/visualiser
cd visualiser
uv sync
```

```bash
git clone https://github.com/mahhie393/visualiser
cd visualiser
pip install -r requirements.txt
```

Open your Jupyter notebook in the cloned directory and import the library.

```python
import visualiser

demo = visualiser.KMeans()
demo.show()
```

This will render an interactive visualisation of the k-means algorithm (k = 5) applied to the [Wine](https://archive.ics.uci.edu/dataset/109/wine) dataset, projected onto 2D. via PCA.

## License

This project is licensed under ISC. License.

The Wine dataset is sourced from the [UC Irvine Machine Learning Repository](https://archive.ics.uci.edu/) and is licensed under Creative Commons Attribution 4.0 International (CC BY 4.0) License.
