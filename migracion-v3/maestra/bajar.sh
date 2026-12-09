#!/bin/sh
# Baja los datos crudos que lee maestra.py, en los commits con que se hizo la hoja (2026-12-03). Uso: sh bajar.sh <carpeta>
set -e
D="$1"; mkdir -p "$D"; cd "$D"
[ -d pyrfume-data ] || git clone -q --filter=blob:none --sparse https://github.com/pyrfume/pyrfume-data
(cd pyrfume-data && git sparse-checkout set goodscents leffingwell ifra_2019 sigma_2014 arctander_1960 dravnieks_1985 && git fetch -q origin 8054ea98ed675005ec10e67359902f500e4911b0 && git checkout -q 8054ea98ed675005ec10e67359902f500e4911b0)
[ -d odt-prediction-ml ] || git clone -q https://github.com/Hvard24/odt-prediction-ml
(cd odt-prediction-ml && git checkout -q fd08102c3e398f6587381eef1292179488c5605f)
[ -d odor_prediction_models ] || git clone -q https://github.com/yuanhonglun/odor_prediction_models
(cd odor_prediction_models && git checkout -q 14aae1a64ef7097e1057c0a35f850aec02704ffb)
echo "listo: $D"
