# Reh bauen
Braucht Python mit numpy und Pillow sowie Blender 5.2. Alles in diesem Ordner ausführen:

1. `python feld.py 0 4` … `python feld.py 3 4` (vier Teile, gern gleichzeitig): Körperform als Abstandsfeld aus `form.py`
2. `blender -b --factory-startup -P bau.py`: Netz, Bildaufteilung, Knochen-Gewichte
3. `python back.py`: Fellbild, Normalenbild und `reh.glb`
4. `python ab.py ../../natur`: Dateien ins Spiel kopieren (samt kleiner Fassungen)
