# -*- coding: utf-8 -*-
"""Contenu du dossier clinique. Chaque texte : "français|español".
Blocs : L lignes · T zone libre · C cases à cocher · G tableau · N notes 0-10 · R blocs côte à côte · I encadré."""
L = lambda *rows, t="": ("L", t, rows)
T = lambda label, hint="", f=1: ("T", label, hint, f)
C = lambda label, *opts: ("C", label, opts)
G = lambda label, cols, rows, f=1: ("G", label, cols, rows, f)
S = lambda label, *items: ("N", label, items)
R = lambda *blocks, f=1: ("R", blocks, f)
I = lambda txt: ("I", txt)

ANAMNESE = [
 ("identité|identidad", "et cadre du suivi|y encuadre", "", [
  L([("Nom, initiales ou code|Nombre, iniciales o código", 3), ("Date de naissance|Fecha de nacimiento", 2), ("Âge|Edad", 1)],
    [("Genre / pronoms|Género / pronombres", 2), ("Situation familiale|Estado civil", 2), ("Enfants (âges)|Hijos (edades)", 2)],
    [("Profession ou études|Profesión o estudios", 3), ("Langue(s) et culture|Lengua(s) y cultura", 3)],
    [("Téléphone|Teléfono", 2), ("E-mail|Correo electrónico", 3)],
    [("Personne à prévenir (lien, téléphone)|Persona de contacto (vínculo, teléfono)", 1)], t="La personne|La persona"),
  L([("Adressé(e) par|Derivado/a por", 3), ("Premier entretien|Primera entrevista", 2)],
    [("Médecin traitant|Médico de cabecera", 1), ("Psychiatre ou autre professionnel|Psiquiatra u otro profesional", 1)],
    [("Aménagements utiles (audition, vue, mobilité, neurodiversité, interprète)|Adaptaciones útiles (audición, vista, movilidad, neurodiversidad, intérprete)", 1)], t="Le contexte|El contexto"),
  C("Le cadre, expliqué et accepté|El encuadre, explicado y aceptado", "Consentement éclairé|Consentimiento informado", "Confidentialité et ses limites|Confidencialidad y sus límites", "Tarif et paiement|Tarifa y pago", "Absences et annulations|Ausencias y cancelaciones", "Protection des données|Protección de datos", "Accord des représentants légaux (mineur)|Acuerdo de los representantes legales (menor)"),
  C("Modalité|Modalidad", "Cabinet|Consulta", "Visio|En línea", "Domicile|Domicilio", "Individuel|Individual", "Couple / famille|Pareja / familia"),
  T("Accords particuliers|Acuerdos particulares", "Qui peut être contacté, dans quel cas, par quel moyen.|A quién se puede contactar, en qué caso y por qué medio.")]),
 ("motif|motivo", "et demande|y demanda", "", [
  T("Motif de consultation|Motivo de consulta", "Avec les mots de la personne.|Con las palabras de la persona.", 1.3),
  R(T("Pourquoi maintenant ?|¿Por qué ahora?", "Élément déclencheur, demande d'un tiers.|Desencadenante, petición de un tercero."), T("Ce qui est attendu du suivi|Qué espera del proceso", "« Comment saurez-vous que cela va mieux ? »|«¿Cómo sabrá que está mejor?»")),
  T("Histoire du problème|Historia del problema", "Début, contexte, évolution, périodes d'amélioration ou d'aggravation.|Inicio, contexto, evolución, períodos de mejora o empeoramiento.", 1.5),
  R(T("Ce qui déclenche ou aggrave|Qué lo desencadena o empeora"), T("Ce qui soulage|Qué lo alivia")),
  T("Déjà essayé, et avec quel effet|Lo que ya ha intentado, y con qué efecto", "", .8),
  S("Retentissement au quotidien, de 0 (aucun) à 10 (majeur)|Impacto en la vida diaria, de 0 (ninguno) a 10 (muy grave)", "Travail / études|Trabajo / estudios", "Couple / famille|Pareja / familia", "Vie sociale|Vida social", "Loisirs|Ocio", "Soin de soi|Autocuidado")]),
 ("tour d'horizon|panorama", "des symptômes|de los síntomas", "Intensité : 0 absent, 1 léger, 2 modéré, 3 marqué. Un repère pour l'entretien, pas une échelle validée.|Intensidad: 0 ausente, 1 leve, 2 moderado, 3 marcado. Una guía para la entrevista, no una escala validada.", [
  G("", ["Domaine|Área", "0-3", "Depuis quand, dans quelles situations|Desde cuándo, en qué situaciones"], ["Tristesse, perte d'intérêt|Tristeza, pérdida de interés", "Anxiété, inquiétude|Ansiedad, preocupación", "Attaques de panique|Ataques de pánico", "Évitements, peurs|Evitaciones, miedos", "Ruminations|Rumiación", "Obsessions, compulsions|Obsesiones, compulsiones",
   "Sommeil, cauchemars|Sueño, pesadillas", "Énergie, fatigue|Energía, cansancio", "Appétit, conduites alimentaires|Apetito, conducta alimentaria", "Attention, mémoire|Atención, memoria", "Irritabilité, colère|Irritabilidad, ira", "Impulsivité|Impulsividad",
   "Humeur très haute, peu de sommeil|Ánimo muy elevado, poco sueño", "Reviviscences, hypervigilance|Reexperimentación, hipervigilancia", "Dissociation, irréalité|Disociación, irrealidad", "Perceptions ou idées inhabituelles|Percepciones o ideas inusuales", "Douleurs, plaintes corporelles|Dolores, quejas corporales", "Estime de soi, honte, culpabilité|Autoestima, vergüenza, culpa"], 6),
  T("Autres éléments, échelles proposées et résultats|Otros elementos, escalas aplicadas y resultados")]),
 ("sécurité|seguridad", "et évaluation du risque|y evaluación del riesgo", "À explorer avec des questions directes et calmes. Poser la question du suicide ne donne pas l'idée.|Explorar con preguntas directas y tranquilas. Preguntar por el suicidio no induce la idea.", [
  G("", ["À explorer|A explorar", "Oui / non|Sí / no", "Fréquence, dernier épisode, contexte|Frecuencia, último episodio, contexto"], [
   "Idées de mort, envie de disparaître|Ideas de muerte, deseo de desaparecer", "Idées suicidaires|Ideas suicidas", "Intention, scénario, date|Intención, plan, fecha", "Accès à un moyen|Acceso a un medio", "Tentative(s) antérieure(s)|Intento(s) anterior(es)", "Automutilation|Autolesiones",
   "Risque pour autrui|Riesgo para otros", "Violences subies (couple, famille, autre)|Violencia sufrida (pareja, familia, otra)", "Mineur ou personne vulnérable en danger|Menor o persona vulnerable en peligro"], 3.2),
  R(T("Facteurs de risque actuels|Factores de riesgo actuales", "Isolement, perte récente, consommation, impulsivité…|Aislamiento, pérdida reciente, consumo, impulsividad…"), T("Facteurs de protection|Factores de protección", "Liens, projets, raisons de vivre, accès aux soins.|Vínculos, proyectos, razones para vivir, acceso a cuidados.")),
  C("Appréciation clinique du risque|Valoración clínica del riesgo", "Faible|Bajo", "Modéré|Moderado", "Élevé|Alto", "Urgent|Urgente", "À réévaluer à chaque séance|Reevaluar en cada sesión"),
  T("Décisions et plan de sécurité|Decisiones y plan de seguridad", "Signes d'alerte, stratégies, personnes à appeler, moyens mis à distance, professionnels prévenus.|Señales de alerta, estrategias, personas a quien llamar, medios fuera del alcance, profesionales avisados.", 1.2),
  I("<b>Urgence, en France</b> 15 ou 112 · Prévention du suicide 3114 · Violences femmes info 3919 · Enfance en danger 119|<b>Urgencias, en España</b> 112 · Conducta suicida 024 · Violencia de género 016 · En otro país, anota aquí abajo los números locales."),
  L([("Ressources locales|Recursos locales", 1)])]),
 ("santé|salud", "et antécédents|y antecedentes", "", [
  R(T("Antécédents médicaux|Antecedentes médicos", "Maladies, opérations, neurologie, douleurs, allergies.|Enfermedades, operaciones, neurología, dolores, alergias."), T("Antécédents psychologiques et psychiatriques|Antecedentes psicológicos y psiquiátricos", "Suivis, hospitalisations, diagnostics posés, ce qui a aidé ou non.|Tratamientos, hospitalizaciones, diagnósticos, qué ayudó y qué no.")),
  T("Antécédents familiaux|Antecedentes familiares", "Santé mentale, addictions, suicide, maladies importantes.|Salud mental, adicciones, suicidio, enfermedades importantes.", .7),
  G("Traitements en cours|Tratamientos actuales", ["Médicament|Medicamento", "Dose|Dosis", "Depuis|Desde", "Prescripteur, effets ressentis|Quién lo receta, efectos"], 4, 1.1),
  G("Consommations et habitudes|Consumos y hábitos", ["", "Quantité et fréquence|Cantidad y frecuencia", "Fonction, conséquences|Función, consecuencias"], ["Tabac, vapotage|Tabaco, vapeo", "Alcool|Alcohol", "Cannabis|Cannabis", "Autres substances|Otras sustancias", "Écrans, jeux, achats|Pantallas, juegos, compras"], 1.4),
  R(T("Sommeil|Sueño"), T("Alimentation|Alimentación"), T("Activité physique|Actividad física"), f=.7)]),
 ("histoire|historia", "de vie|de vida", "Avancer au rythme de la personne. Le détail d'un trauma n'est pas nécessaire pour commencer à aider.|Avanzar al ritmo de la persona. No hace falta el detalle de un trauma para empezar a ayudar.", [
  R(T("Naissance et petite enfance|Nacimiento y primera infancia", "Grossesse, développement, séparations.|Embarazo, desarrollo, separaciones."), T("Enfance et scolarité|Infancia y escolaridad", "Apprentissages, amis, harcèlement.|Aprendizajes, amigos, acoso.")),
  R(T("Adolescence|Adolescencia", "Identité, liens, prises de risque.|Identidad, vínculos, conductas de riesgo."), T("Vie adulte et travail|Vida adulta y trabajo", "Études, parcours, transitions.|Estudios, trayectoria, transiciones.")),
  G("Ligne de vie|Línea de vida", ["Âge / année|Edad / año", "Événement marquant (joie, perte, rupture, déménagement…)|Acontecimiento importante (alegría, pérdida, ruptura, mudanza…)", "Ce que cela a changé|Lo que cambió"], 7, 2),
  T("Événements potentiellement traumatiques|Acontecimientos potencialmente traumáticos", "Ce que la personne souhaite en dire aujourd'hui, et ce qui reste à aborder plus tard.|Lo que la persona desea contar hoy, y lo que queda para más adelante.", .8)]),
 ("famille|familia", "et relations|y relaciones", "", [
  ("P", "Génogramme|Genograma", "Espace pour dessiner à la main ou au stylet.|Espacio para dibujar a mano o con lápiz digital.", 2),
  R(T("Parents ou figures d'attachement|Padres o figuras de apego"), T("Fratrie et climat familial|Hermanos y clima familiar")),
  R(T("Couple, vie affective et sexuelle|Pareja, vida afectiva y sexual", "Si pertinent, avec accord.|Si es pertinente, con acuerdo."), T("Amitiés et réseau de soutien|Amistades y red de apoyo", "Sur qui compter en cas de difficulté ?|¿Con quién puede contar?")),
  T("Culture, migration, croyances, appartenances|Cultura, migración, creencias, pertenencias", "Ce qui donne du sens, ce qui pèse, discriminations vécues.|Lo que da sentido, lo que pesa, discriminaciones vividas.", .8)]),
 ("ressources|recursos", "et observation clinique|y observación clínica", "", [
  R(T("Forces et qualités|Fortalezas y cualidades"), T("Valeurs et projets|Valores y proyectos"), T("Stratégies qui aident|Estrategias que ayudan"), f=1.1),
  G("Observation pendant l'entretien|Observación durante la entrevista", ["", "Ce que j'observe|Lo que observo"], ["Présentation, comportement|Presentación, conducta", "Contact, regard|Contacto, mirada", "Langage, débit|Lenguaje, ritmo", "Humeur et affects|Ánimo y afectos", "Pensée (cours, contenu)|Pensamiento (curso, contenido)", "Perceptions|Percepciones", "Orientation, attention, mémoire|Orientación, atención, memoria", "Conscience des difficultés|Conciencia de las dificultades", "Motivation au changement|Motivación para el cambio"], 3),
  R(T("Alliance|Alianza", "Qualité du lien, confiance, réserves.|Calidad del vínculo, confianza, reservas."), T("Points à explorer|Puntos por explorar"))]),
 ("synthèse|síntesis", "et formulation du cas|y formulación del caso", "", [
  G("", ["Facteurs|Factores", "Dans l'histoire de cette personne|En la historia de esta persona"], ["Le problème, en une phrase|El problema, en una frase", "Prédisposants (vulnérabilités)|Predisponentes (vulnerabilidades)", "Précipitants (déclencheurs)|Precipitantes (desencadenantes)", "De maintien (ce qui entretient)|De mantenimiento (lo que lo sostiene)", "De protection (ressources)|De protección (recursos)"], 2.3),
  T("Hypothèses de compréhension|Hipótesis de comprensión", "À partager et ajuster avec la personne. Diagnostic éventuel, selon votre titre et votre cadre légal.|Para compartir y ajustar con la persona. Diagnóstico eventual, según su título y marco legal.", 1.2),
  G("Objectifs thérapeutiques|Objetivos terapéuticos", ["Objectif concret, choisi ensemble|Objetivo concreto, elegido en conjunto", "Comment on verra le progrès|Cómo veremos el progreso", "Départ 0-10|Inicio 0-10"], 3, 1.3),
  L([("Approche et outils|Enfoque y herramientas", 3), ("Fréquence|Frecuencia", 1), ("Bilan d'étape prévu le|Revisión prevista el", 1.3)], [("Orientations ou avis complémentaires|Derivaciones u opiniones complementarias", 1)], t="Plan de suivi|Plan de tratamiento")]),
]

SUIVI = [
 ("vue d'ensemble|vista general", "des séances|de las sesiones", "", [
  G("", ["N°", "Date|Fecha", "Thème principal|Tema principal", "État 0-10|Estado 0-10", "Risque|Riesgo", "À reprendre|Por retomar"], 18, 1)]),
 ("séance|sesión", "", "", [
  L([("Séance n°|Sesión n.º", 1), ("Date|Fecha", 1.5), ("Durée|Duración", 1), ("Modalité|Modalidad", 1.5)]),
  S("Aujourd'hui, de 0 à 10|Hoy, de 0 a 10", "Humeur|Ánimo", "Anxiété|Ansiedad", "Sommeil|Sueño", "Énergie|Energía", "Espoir|Esperanza"),
  R(T("Depuis la dernière fois|Desde la última vez", "Événements, progrès, difficultés.|Acontecimientos, avances, dificultades."), T("Retour sur l'exercice proposé|Revisión de la tarea propuesta")),
  T("Contenu de la séance|Contenido de la sesión", "Thèmes, faits importants, paroles entre guillemets.|Temas, hechos importantes, palabras textuales entre comillas.", 2),
  R(T("Interventions et outils|Intervenciones y herramientas"), T("Réactions, prises de conscience|Reacciones, tomas de conciencia")),
  C("Sécurité|Seguridad", "Risque exploré|Riesgo explorado", "Rien à signaler|Sin novedad", "Vigilance|Vigilancia", "Plan de sécurité activé|Plan de seguridad activado"),
  R(T("D'ici la prochaine séance|Hasta la próxima sesión"), T("À reprendre|Por retomar"), f=.8),
  L([("Prochain rendez-vous|Próxima cita", 1), ("Objectif travaillé|Objetivo trabajado", 2)])]),
 ("bilan d'étape|revisión", "où en sommes-nous ?|¿dónde estamos?", "À remplir ensemble, toutes les 6 à 8 séances par exemple.|Para completar en conjunto, por ejemplo cada 6 u 8 sesiones.", [
  L([("Date|Fecha", 1), ("Nombre de séances|Número de sesiones", 1)]),
  G("Objectifs|Objetivos", ["Objectif|Objetivo", "Départ|Inicio", "Actuel|Actual", "Ce qui a changé|Lo que ha cambiado"], 3, 1.2),
  R(T("Ce qui aide|Lo que ayuda"), T("Ce qui freine|Lo que frena")),
  T("Le regard de la personne sur le suivi|La mirada de la persona sobre el proceso", "Rythme, lien, sujets évités, ce qu'elle aimerait changer.|Ritmo, vínculo, temas evitados, lo que le gustaría cambiar."),
  T("Mise à jour de la formulation|Actualización de la formulación"),
  C("Décision|Decisión", "Continuer|Continuar", "Ajuster les objectifs|Ajustar los objetivos", "Espacer|Espaciar", "Orienter|Derivar", "Préparer la fin|Preparar el cierre"),
  T("Ajustements décidés|Ajustes decididos", "", .8)]),
 ("coordination|coordinación", "et supervision|y supervisión", "", [
  G("Échanges avec d'autres professionnels|Contactos con otros profesionales", ["Date|Fecha", "Avec qui|Con quién", "Objet et décision|Motivo y decisión", "Accord|Acuerdo"], 8, 2),
  T("Questions pour la supervision|Preguntas para la supervisión", "Sans élément permettant d'identifier la personne.|Sin datos que permitan identificar a la persona."),
  T("Mon vécu de thérapeute|Mi vivencia como terapeuta", "Ce que ce suivi me fait vivre, mes limites, ce dont j'ai besoin.|Lo que este caso me mueve, mis límites, lo que necesito.")]),
]

BILAN = [
 ("bilan final|balance final", "le chemin parcouru|el camino recorrido", "", [
  L([("Début du suivi|Inicio", 1), ("Fin du suivi|Cierre", 1), ("Nombre de séances|N.º de sesiones", 1)]),
  C("Fin du suivi|Cierre del proceso", "Objectifs atteints|Objetivos alcanzados", "Accord mutuel|Acuerdo mutuo", "Orientation|Derivación", "Interruption|Interrupción", "Autre|Otro"),
  T("Demande initiale|Demanda inicial", "", .7),
  G("Évolution des objectifs|Evolución de los objetivos", ["Objectif|Objetivo", "Départ|Inicio", "Fin|Final", "Observations|Observaciones"], 3, 1),
  G("Évolution au quotidien, de 0 à 10|Evolución en la vida diaria, de 0 a 10", ["", "Départ|Inicio", "Fin|Final", "Ce qui a changé|Lo que ha cambiado"], ["Humeur|Ánimo", "Anxiété|Ansiedad", "Sommeil|Sueño", "Relations|Relaciones", "Travail / études|Trabajo / estudios", "Estime de soi|Autoestima"], 1.7),
  T("Synthèse de l'évolution|Síntesis de la evolución", "Étapes clés, interventions utiles, échelles repassées.|Etapas clave, intervenciones útiles, escalas repetidas.", 1.3)]),
 ("garder le cap|mantener el rumbo", "prévenir la rechute|prevenir la recaída", "À compléter avec la personne : elle peut en garder une copie.|Para completar con la persona: puede quedarse con una copia.", [
  R(T("Ce que j'ai appris sur moi|Lo que aprendí sobre mí"), T("Ce qui m'aide vraiment|Lo que de verdad me ayuda")),
  G("Mes signaux|Mis señales", ["Quand je remarque…|Cuando noto…", "Je fais…|Hago…", "Je contacte…|Contacto a…"], 5, 1.6),
  R(T("Situations à anticiper|Situaciones que anticipar"), T("Mes personnes ressources|Mis personas de apoyo")),
  T("Mes prochains pas|Mis próximos pasos", "", .8),
  T("Un mot pour moi, à relire un jour difficile|Unas palabras para mí, para releer un día difícil", "", .9)]),
 ("conclusions|conclusiones", "et recommandations|y recomendaciones", "", [
  T("Difficultés qui persistent|Dificultades que persisten"),
  T("Évaluation du risque à la fin du suivi|Evaluación del riesgo al cierre", "", .7),
  T("Recommandations|Recomendaciones", "Poursuite, reprise, autre prise en charge, hygiène de vie.|Continuidad, reinicio, otra atención, hábitos."),
  G("Points de suivi|Seguimiento posterior", ["", "Date|Fecha", "Nouvelles, décision|Noticias, decisión"], ["À 1 mois|Al mes", "À 3 mois|A los 3 meses", "À 6 mois|A los 6 meses"], .9),
  T("Le retour de la personne sur le suivi|La opinión de la persona sobre el proceso", "Ce qui a compté, ce qui a manqué.|Lo que fue importante, lo que faltó."),
  T("Mon retour de thérapeute|Mi reflexión como terapeuta", "Ce que ce suivi m'a appris.|Lo que me enseñó este caso.", .7),
  L([("Fait à, le|Lugar y fecha", 1), ("Signature|Firma", 1)])]),
 ("compte rendu|informe", "à transmettre|para entregar", "Seulement avec l'accord de la personne, et seulement l'information utile au destinataire.|Solo con el acuerdo de la persona, y solo la información útil para quien lo recibe.", [
  L([("Destinataire|Destinatario", 2), ("Date|Fecha", 1)], [("Professionnel, titre, n° d'enregistrement|Profesional, título, n.º de registro", 1)], [("Objet et demande à l'origine de cet écrit|Motivo y solicitud de este informe", 1)]),
  T("Contexte et motif du suivi|Contexto y motivo del proceso"),
  T("Synthèse clinique|Síntesis clínica", "Distinguer les faits observés, les propos rapportés et les hypothèses.|Distinguir hechos observados, relatos e hipótesis.", 1.6),
  T("Conclusion et recommandations|Conclusión y recomendaciones"),
  C("Avant l'envoi|Antes de enviar", "Relu avec la personne|Leído con la persona", "Accord obtenu|Acuerdo obtenido", "Envoi sécurisé|Envío seguro", "Copie au dossier|Copia en el expediente"),
  L([("Signature|Firma", 1)])]),
]
