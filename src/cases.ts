import type { SourceId } from './sources';

export type Evidence = { title: string; kind: string; text: string; refs: SourceId[]; tool?: string };
type Proposal = { label: string; feedback: string };
type Moment = [date: string, label: string, description: string];
export type CaseFile = {
  id: string; number: string; subject: string; title: string; location: string; period: string;
  image: string; imageCredit: string; deck: string; opening: string; question: string; context: string;
  evidence: Evidence[]; timeline: Moment[]; timelineRefs: SourceId[]; options: Proposal[]; answer: number;
  resolution: string; uncertainty: string; refs: SourceId[];
};

export const cases: CaseFile[] = [
  {
    id:'inventory-1192',number:'001',subject:'PROVENANCE',title:'Inventory No. 1192',location:'Katowice / Plauen',period:'1939–2023',
    image:'inventory.webp',imageCredit:'AI-assisted editorial illustration',
    deck:'Four impressions went into a museum ledger. Only two were accounted for after the war.',
    opening:'A panorama of an industrial town comes up for sale in Plauen, Saxony, in February 2023. From the front it looks like the kind of nineteenth-century print a collector might pass over. The decisive details are on the reverse. A museum worker in Katowice receives a tip about the listing and finds a number that leads straight back into the prewar register.',
    question:'What can the public record establish about the impression listed in Germany?',
    context:'Ernst Wilhelm Knippel made lithographic views of Upper Silesia. Królewska Huta, now part of Chorzów, was one of his subjects. The Silesian Museum, established in 1929, kept four impressions under one inventory entry. Its records let investigators distinguish sheets that might look identical from the front.',
    evidence:[
      {title:'The four entries',kind:'Museum inventory · editorial transcription',tool:'ledger',refs:['museum','ministry'],text:'The museum describes a handwritten annotation recording that impressions 2 and 3 had been recovered. The ministry identifies 1192/1 and 1192/4 as the two wartime losses entered in a 1992 catalogue. Read the suffixes as identifiers for physical sheets. A common title, artist and image can identify the design while leaving the identity of an impression unresolved.'},
      {title:'Marks on the reverse',kind:'Provenance evidence · explanatory diagram',tool:'stamp',refs:['museum','ministry','knippel'],text:'The photographic material in the listing led the museum to identify the work as part of its prewar collection. A stamp alone would be weaker. The museum explains that some stamps in this context marked clearance for export. The relevant distinction is between permission for a work to leave the country and evidence of an institution having accessioned it. A handwritten number that matches a historical inventory makes the second reading stronger.'},
      {title:'The wartime route',kind:'Custody history · institutional account',tool:'timeline',refs:['ministry','wilanow'],text:'Occupying authorities used the Katowice museum building as a store. Some holdings went to the museum in Bytom. During 1943–44, objects from those holdings were sent west, including to a Franciscan monastery near Prudnik. The ministry describes damage and dispersal there and treats this as the likely setting of the loss. That account follows the collection. It does not give a continuous itinerary for either missing sheet.'},
      {title:'A date that will not settle',kind:'Source comparison · conflicting dates',tool:'dates',refs:['museum','ministry','wilanow'],text:'The museum’s announcement describes the recovered work as made around 1890. The ministry and Wilanów accounts give 1840–1850. Both accounts discuss the 2023 return. Nothing in these releases shows whether the dates refer to a design, a printing, or simply different cataloguing judgments. Agreement about the restitution is separate from agreement about the date.'},
    ],
    timeline:[['1929','Museum established','The new museum builds a collection that includes four impressions of this lithograph.'],['1943–44','Collections dispersed','Holdings from Bytom are evacuated west. The ministry connects some Katowice objects with the monastery near Prudnik.'],['1992','Losses catalogued','The published inventory of art losses records two missing suffixes.'],['Feb 2023','Listed in Plauen','The Mehlis listing prompts examination of the photographed marks.'],['20 Sep 2023','Returned to the museum','The ministry presents the work in Warsaw after the possessor agrees to return it voluntarily.']],
    timelineRefs:['museum','ministry'],
    options:[
      {label:'The print merely passed through an export office.',feedback:'Compare The four entries with Marks on the reverse. The accession evidence and the museum’s identification carry more weight than the presence of a stamp alone.'},
      {label:'A museum impression was identified. The public release leaves its suffix open.',feedback:'This makes the strongest claim the available record supports. The notices identify the institution and document the return while leaving the exact recovered suffix unstated.'},
      {label:'The recovered sheet can be assigned a specific missing suffix.',feedback:'The four entries identify 1192/1 and 1192/4 as wartime losses. The cited restitution notices supply no reliable match between the returned sheet and one of those two suffixes.'}],
    answer:1,
    resolution:'The restitution is documented. The ministry presented its provenance findings to the possessor, who chose to return the print voluntarily, and the museum received it in September 2023. The four-entry inventory and the marks on the photographed sheet connect the auction object to the prewar collection. The decisive work was identifying an impression of a reproducible image as a particular museum holding.',
    uncertainty:'The sources leave the recovered suffix and the sheet’s full wartime itinerary open. The circa 1890 museum date and the ministry’s 1840–1850 range remain side by side.',
    refs:['museum','ministry','wilanow','knippel'],
  },
  {
    id:'the-palace',number:'002',subject:'URBAN HISTORY',title:'A Palace Out of Place',location:'Warsaw, Poland',period:'1970',
    image:'palace.webp',imageCredit:'AI-assisted editorial illustration',
    deck:'The façade is familiar. The street around it no longer agrees with the archive.',
    opening:'In an August 1970 photograph, Adam Urbanek frames a neoclassical palace in front of the blocks of the Za Żelazną Bramą estate. Other photographs show the same columns and the same surrounding city, yet the building’s relationship to Iron Gate Square looks different. Start with the facade. Then try to account for the building underneath it.',
    question:'How did Warsaw change the palace’s relationship to the Saxon Axis?',
    context:'The Saxon Axis is an urban sequence of spaces and sightlines, including the principal avenue of the Saxon Garden. The palace formerly stood on the north frontage of Iron Gate Square. A plan for the postwar city proposed using it to close the western perspective of the axis. This was an intervention in a surviving urban composition.',
    evidence:[
      {title:'Two orientations',kind:'Urban record · schematic plan',tool:'palace',refs:['warsaw','nacbook','pap'],text:'Use the present garden axis as a fixed reference, then compare the old frontage with the present facade. The axis remains in place while the main block changes its relationship to it. The model fixes one corner for clarity. It visualizes the published angular difference, without claiming to reproduce every part of the actual track geometry.'},
      {title:'What the camera saw',kind:'Historical photographs · archive records',tool:'photo',refs:['nac','pytko','pap','palacePhoto'],text:'Rutowska photographed the work in progress. Inspect the archive’s sequence for the separated wings, the main block and the understructure. Urbanek’s PAP photograph shows the palace after the operation, with the new housing estate behind it. The sequences answer different questions. One shows what workers did to the building, the other how it sat in the city after the work.'},
      {title:'The load path',kind:'Engineering account · reported measurements',refs:['pap','nac'],text:'The PAP account puts the palace at about 65 by 16 metres and more than 8,000 tonnes. Workers cut the main block free of its foundations and side wings, supported it on steel trusses and moved those supports along rails. This is a question of where the weight went at each stage. The mass still needed a continuous path into the ground while the building was in motion.'},
      {title:'The calendar and the remains',kind:'Chronology · conflicting summaries',tool:'timeline',refs:['pap','nacbook'],text:'PAP gives 30 March to 18 May, seven weeks, and says parts of the trusses and track bed remained under the palace. The National Digital Archives album’s caption says the operation took a month. The records may count stages differently, but the caption does not say so. Use the explicit endpoints for the timeline and retain the other description as a discrepancy.'},
    ],
    timeline:[['Before 1970','North frontage','The palace faces Iron Gate Square from its original alignment.'],['30 Mar 1970','Start of PAP’s interval','The main block is freed and supported for the operation.'],['Spring 1970','Trusses and rails','The historic structure moves over a temporary railway support system.'],['18 May 1970','End of PAP’s interval','The palace stands in its new alignment.'],['Aug 1970','PAP photograph','Adam Urbanek photographs the repositioned palace.']],
    timelineRefs:['pap','nac'],
    options:[
      {label:'Only the square and camera position changed.',feedback:'Two orientations and the archive photographs show a change of alignment. Changing where a camera stands cannot account for the separated wings and moving platform.'},
      {label:'A replica with a copy of the old façade was built on the axis.',feedback:'What the camera saw and The load path document the existing main block being freed and supported on trusses.'},
      {label:'The main block was moved and rotated on an engineered support system.',feedback:'The archive’s work-in-progress photographs and PAP’s account support physical rotation of the existing main block.'}],
    answer:2,
    resolution:'The palace’s main block was separated from its old supports and moved on rails to align its front with the Saxon Axis. The angle cited by PAP and the National Digital Archives is 74 degrees. The surviving urban alignment, the photograph series and the engineering description support one another. The operation changed a building’s place in the city while retaining the structure people recognized.',
    uncertainty:'The schematic preserves the reported angular difference. It omits the exact pivot path and construction tolerances. The duration varies between sources.',
    refs:['pap','nac','nacbook','warsaw','pytko','palacePhoto'],
  },
  {
    id:'nine-day-signal',number:'003',subject:'GEOPHYSICS',title:'The Nine-Day Signal',location:'East Greenland',period:'September 2023',
    image:'signal.webp',imageCredit:'AI-assisted editorial illustration',
    deck:'Seismic instruments picked up a remarkably steady rhythm. It was still there days later.',
    opening:'On 16 September 2023, a signal appeared on instruments across the planet. Expand the first few minutes and the trace repeats. Pull back and the repetition goes on long after the onset. The investigators faced a puzzle in two parts: locating an event in East Greenland and finding a physical process that could keep a rhythm for nine days.',
    question:'What could sustain the observed signal at such a stable frequency?',
    context:'A seismometer measures ground motion. A trace contains a mixture of sources, and the timing and frequency of that motion can help distinguish them. Here the unusually strong narrow peak sat near 10.88 millihertz. That is roughly one cycle every 92 seconds, far below audible frequencies.',
    evidence:[
      {title:'Read the rhythm',kind:'Published measurement · synthetic waveform',tool:'signal',refs:['science','usgs','earthscope'],text:'At 10.88 millihertz the model completes about 6.5 cycles in ten minutes. Compare the plotted waveform with its frequency spectrum and follow the envelope over nine days. The trace is an educational sinusoid with illustrative damping. Its frequency and duration come from the paper. Its amplitudes and decay are neither calibrated nor sampled from a station.'},
      {title:'A location with two signatures',kind:'Published observations',refs:['science','ucl','supplement'],text:'Seismic analysis placed the source in East Greenland. The researchers distinguished an initial, higher-frequency signal associated with a mass movement from the long-lived, near-single-frequency signal. Local observations, mapped deposits and before-and-after imagery gave the team other ways to test the location independently of how the long-period record sounded.'},
      {title:'A slope falls into water',kind:'Published estimates · event chronology',tool:'timeline',refs:['science','usgs'],text:'A rock and ice avalanche of roughly 25 million cubic metres entered Dickson Fjord after glacial thinning. The study puts the initial tsunami at about 200 metres near the source. That estimate describes the initial event, not the height of the smaller oscillation that survived in the fjord and not a uniform wave height along its shoreline.'},
      {title:'A basin that can ring',kind:'Educational simulation · standing wave',tool:'fjord',refs:['science','zenodo','supplement'],text:'The paper models the long-lived motion as a seiche. Water alternates between sides of the fjord, with a region near the middle moving less. The shifting water load exerts a repeating force on the solid Earth. Compare sides at the same instant, then change the phase. This simplified cross-section illustrates the mode rather than reproducing the researchers’ bathymetry or fluid model.'},
    ],
    timeline:[['16 Sep · 12:35 UTC','Onset','The study dates the slope failure to approximately this time.'],['First minutes','Tsunami','The avalanche generates a wave that travels through the fjord system.'],['Following days','Narrow-band signal','Many seismic stations and sensitive instruments detect the repeating period.'],['About day nine','Trace fades','The paper reports observations of the signal for up to nine days.'],['Sep 2024','Study published','The authors publish their interdisciplinary reconstruction and reproducibility materials.']],
    timelineRefs:['science','ucl','zenodo'],
    options:[
      {label:'A conventional earthquake explains the entire nine-day record.',feedback:'Read the rhythm shows the unusually narrow peak and long duration. A location with two signatures distinguishes the initial event from the process that persisted.'},
      {label:'A rock and ice avalanche started a tsunami and a persistent fjord oscillation.',feedback:'The source location, field observations, narrow peak and modelled standing wave fit this sequence.'},
      {label:'The rhythm came from a faulty seismic instrument.',feedback:'The study reports the signal across a global network and on different kinds of instruments. A local sensor fault cannot explain these observations.'}],
    answer:1,
    resolution:'The strongest explanation is a chain of events. A slope collapse entered the fjord and launched a tsunami. The shape of the basin trapped part of that energy in a long-lived standing oscillation. The changing water load drove a recurring seismic signal, linking a local disturbance to records around the world. The agreement between the location, frequency, duration and model is what makes the inference persuasive.',
    uncertainty:'The plotted envelope is hypothetical. The original paper gives uncertainties and details of the modelling. The audio transposes the published frequency into hearing range and is also synthetic.',
    refs:['science','ucl','usgs','zenodo','supplement','earthscope'],
  },
  {
    id:'hidden-painting',number:'004',subject:'CONSERVATION',title:'The Wall Behind Her',location:'Dresden, Germany',period:'c. 1657–2021',
    image:'vermeer-before.jpg',imageCredit:'Johannes Vermeer · public-domain reproduction',
    deck:'For generations the wall looked empty. The paint recorded a different history.',
    opening:'A woman stands at a window with a letter. Light reaches her face, the rumpled carpet and a pale wall. For generations that expanse was part of what viewers recognized as Vermeer’s composition. In Dresden, investigators found a second history written in its paint. The traces raised a question that an image alone could not answer: who had made the wall look empty?',
    question:'Which explanation best accounts for the order of the paint layers?',
    context:'Vermeer painted Girl Reading a Letter at an Open Window around 1657–1659. The canvas, held by Dresden’s Gemäldegalerie Alte Meister, measures about 83 by 64.5 centimetres. For much of the painting’s public life, the wall was read as an intentional compositional balance against the window and the woman.',
    evidence:[
      {title:'A shape beneath the surface',kind:'Imaging record · conservation account',refs:['skd','skditem'],text:'An X-radiograph in 1979 revealed a painted figure on the back wall. Radiography can make a buried form visible when paints attenuate X-rays differently. The image said that the figure was there. It did not establish who had covered it or how much time had elapsed between the layers. For decades an artist’s revision remained a plausible account.'},
      {title:'A layer of time',kind:'Material evidence · explanatory cross-section',tool:'layers',refs:['skd'],text:'During treatment, samples from the overpainted zone showed aged transparent layers and accumulated dirt between the original and the covering paint. Think of the dirt as a chronological boundary. It had to arrive after the inner painting was finished and before someone applied the flat layer. The order and condition of the materials were more important to the attribution than the image in the X-ray.'},
      {title:'Compare the two states',kind:'Public-domain artwork reproductions',tool:'art',refs:['skd','vermeerBefore','vermeerAfter'],text:'Use the split to compare reproductions of the same canvas. The restored image in the inner frame shows Cupid. The change is concentrated behind the central figure, although differences in photography and surface treatment also affect color. Zoom into the wall, then return to the whole painting. The foreground letter now sits within a composition that also contains a visual clue about love.'},
      {title:'The conservation decision',kind:'Conservation history · institutional record',tool:'timeline',refs:['skd','oldmaster'],text:'The museum began restoration in 2017. After consultation and analysis, conservators removed later paint in a controlled process, working under magnification. Dresden showed a partially uncovered state in 2019 and presented the restored work in 2021. What visitors see now reflects a conservation decision based on the physical sequence of the paint layers.'},
    ],
    timeline:[['c. 1657–1659','Canvas painted','Vermeer makes the letter-reading scene.'],['1979','Radiograph','A concealed picture is documented beneath the wall paint.'],['2017','Restoration begins','Treatment makes the relevant paint-layer examination possible.'],['2019','Work in progress','Dresden presents the partially uncovered figure.'],['2021','Restored canvas presented','The restored state is shown in the Dresden exhibition.']],
    timelineRefs:['skd','skditem'],
    options:[
      {label:'Vermeer covered the figure as part of finishing the picture.',feedback:'A layer of time is the critical entry. The accumulated material separates the original composition from the overpaint and led conservators to conclude that the intervention happened later.'},
      {label:'An unidentified later hand painted over Vermeer’s finished composition.',feedback:'The material sequence supports a later alteration. It does not identify a painter or establish a motive.'},
      {label:'The figure is an artifact of imaging and never existed in paint.',feedback:'Compare the two states shows the actual restored surface. Conservation revealed the figure in paint, independently of the radiograph.'}],
    answer:1,
    resolution:'The wall was changed by a later hand. The radiograph first enabled the question. The material evidence established the order of events, and the restoration made the buried image visible. The painted Cupid stands on masks, a motif connected by Dresden’s curators with sincerity in love. That is a grounded reading of the composition. The contents of the young woman’s letter are still unavailable to the viewer.',
    uncertainty:'The sources leave the name and motive of the person who covered the figure unresolved. The interactive strata show layer order and omit measured thickness and microscopic texture.',
    refs:['skd','skditem','oldmaster','vermeerBefore','vermeerAfter'],
  },
  {
    id:'underground-museum',number:'005',subject:'HIDDEN INFRASTRUCTURE',title:'The Underground Museum',location:'London, United Kingdom',period:'1939–1946',
    image:'underground.webp',imageCredit:'AI-assisted editorial illustration',
    deck:'The museum’s galleries emptied. Its collections followed more than one route.',
    opening:'A photograph in a British Museum newsletter shows a curved tunnel filled with rows of boxes. Another shows men handling a load beside rails. Neither was taken in a gallery. The caption puts both at Aldwych, a short Underground branch off Holborn. Other wartime records point much farther west. The archival question is which objects followed which route.',
    question:'How did Aldwych fit into the British Museum’s wartime evacuation?',
    context:'Opened as Strand in 1907, the station was renamed Aldwych in 1915. It stood at the end of a short branch from Holborn. By the Second World War part of the infrastructure was already little used. Passenger service was suspended in 1940, and the station gained overlapping roles during the war. Its final passenger closure came in 1994.',
    evidence:[
      {title:'The spur off Holborn',kind:'Transport archive · schematic map',tool:'tube',refs:['tfl','historic'],text:'Aldwych was on a branch, beyond the through route. Its disused platform and running tunnel offered a protected space within London. The station also served as an air-raid shelter. Those uses belong to the same complex, but each claim needs its own record. A shelter photograph alone cannot establish what the museum kept down there.'},
      {title:'The crates and the rails',kind:'Archival photographs · catalogue review',tool:'photo',refs:['itp','iwm'],text:'On page 31, the British Museum’s newsletter identifies crates as storage for photographic glass plates and describes another image as showing artefacts at the station. These captions identify two kinds of evidence for storage. Compare them with IWM D 1675, which records air-raid sheltering. A photograph can answer where and how without supplying an item-by-item inventory.'},
      {title:'A distributed inventory',kind:'Institutional records · destination matching',tool:'storage',refs:['itp','historic','parliament'],text:'Some Parthenon sculptures and the photographed glass plates can be connected with Aldwych. The British Museum account separately describes evacuated holdings protected in a purpose-built tunnel in Wales. Treat the latter as a collection group and hold the individual contents open. An empty display case in London establishes a departure, not a destination.'},
      {title:'Back above ground',kind:'Transport and museum chronology',tool:'timeline',refs:['tfl','bm','parliament'],text:'TfL places the wartime closure between 1940 and 1946. The postwar return of collections was a separate process from restoration of the railway. Museum evidence to Parliament puts the sculptures’ return from storage to public view in 1949. Repairs to the Duveen Gallery took longer. The collection came back in stages, so there is no single reopening date that describes both institutions.'},
    ],
    timeline:[['1907','Strand station opens','The terminal serves a short spur from Holborn.'],['1915','Aldwych name adopted','The former Strand station is renamed.'],['1939–45','Protective storage','Collections are dispersed among separate refuges. Certain heavy sculptures and glass plates are documented at Aldwych.'],['1940–46','Passenger service suspended','The station serves emergency roles during the war, then reopens.'],['1949','Sculptures reappear','The museum’s parliamentary evidence gives this year for re-emergence after the war.'],['1994','Passenger closure','The branch ceases public operation.']],
    timelineRefs:['tfl','itp','parliament'],
    options:[
      {label:'All evacuated objects were stored together beneath Aldwych.',feedback:'The distributed inventory and British Museum newsletter identify a separate Welsh refuge. Finding specific groups in the Underground does not locate the rest of the collection.'},
      {label:'Aldwych housed shelterers only. The museum’s holdings all left London.',feedback:'The crates and the rails identifies original photographs of museum material at Aldwych. Historic England also records wartime storage in the station infrastructure.'},
      {label:'Aldwych was one local refuge in a wider, distributed evacuation.',feedback:'This fits the photographs, the station record and the museum’s account of separate storage in Wales.'}],
    answer:2,
    resolution:'The museum used more than one refuge. Aldwych let heavy or vulnerable material take shelter below central London while other holdings were moved outside the city. Together, the transport record and museum captions show how ordinary infrastructure acquired an extraordinary use. The photographs also show why the physical scene alone can mislead. The same branch could appear in one archive as a public shelter and in another as museum storage.',
    uncertainty:'The selected records link some holdings to destinations. They do not reconstruct a complete movement ledger or suggest that every Parthenon sculpture followed the same itinerary.',
    refs:['tfl','historic','itp','bm','parliament','iwm'],
  },
];
