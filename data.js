/*
  Liste des lieux du campus Lombarderie.
  b est le numéro du bâtiment sur le plan.
  rooms contient les noms de salles visibles dans la recherche.
  Vérifiez les associations avec les vrais bâtiments avant publication.
*/

const PLACES = [
  { id: "inf",  b: "15", code: "INF",   type: "enseignement",
    name: "Bât. Enseignement Informatique", desc: "Salles info, TD, amphi",
    rooms: ["Salle info 1", "Salle info 2", "Salle info 3", "TD 101", "TD 102", "Amphi Info"] },
  { id: "bat1", b: "1",  code: "BAT-1", type: "admin",
    name: "Bât. Administratif & Scolarité", desc: "Amphis A, B, C, D, E — Scolarité",
    rooms: ["Amphi A", "Amphi B", "Amphi C", "Amphi D", "Amphi E", "Scolarité", "Accueil"] },
  { id: "caf",  b: "29", code: "CAF",   type: "service",
    name: "Cafet'", desc: "Cafétéria · 7h30–15h",
    rooms: [], keywords: ["café", "cafeteria", "manger", "snack"] },
  { id: "bat2", b: "2",  code: "BAT-2", type: "enseignement",
    name: "Bât. Enseignement Amphi Pasteur", desc: "Amphithéâtre Pasteur",
    rooms: ["Amphi Pasteur"] },
  { id: "bat3", b: "3",  code: "BAT-3", type: "recherche",
    name: "Recherche Physique", desc: "Laboratoire de recherche physique",
    rooms: ["Labo physique"] },
  { id: "bat4", b: "4",  code: "BAT-4", type: "recherche",
    name: "Recherche Géologie", desc: "Labo. planétologie & géodynamique",
    rooms: ["LPG"] },
  { id: "bat5", b: "5",  code: "BAT-5", type: "tp",
    name: "TP Zoologie Botanique", desc: "Salles de TP biologie",
    rooms: ["TP Zoologie", "TP Botanique"] },
  { id: "bat10", b: "10", code: "BAT-10", type: "enseignement",
    name: "Bât. 10 — Salles de TD", desc: "Salles D01 à D20",
    rooms: Array.from({ length: 20 }, (_, i) => "Salle D" + String(i + 1).padStart(2, "0")) },
  { id: "bu",   b: "18", code: "BU",    type: "bu",
    name: "Bibliothèque Sciences", desc: "BU · salles de travail en groupe",
    rooms: ["Salle de travail 1", "Salle de travail 2"], keywords: ["bibliotheque", "bu", "livres", "réviser"] },
  { id: "ru",   b: "16", code: "RU",    type: "resto",
    name: "Restaurant Universitaire", desc: "RU · 11h30–13h45",
    rooms: [], keywords: ["ru", "resto", "crous", "déjeuner", "manger"] },
];
