// Initial map of sectors and their designated colors
export const sectorColors = {
    "Logic": "#ff4757",
    "Emotion": "#ff61a6",
    "Memory": "#1e90ff",
    "Perception": "#2ed573",
    "Action": "#ffa502"
};

// Seed database of word associations
export const initialData = {
    nodes: [
        { id: "n1", word: "Cognition", group: "Logic" },
        { id: "n2", word: "Reason", group: "Logic" },
        { id: "n3", word: "Plan", group: "Logic" },
        
        { id: "n4", word: "Feeling", group: "Emotion" },
        { id: "n5", word: "Joy", group: "Emotion" },
        { id: "n6", word: "Fear", group: "Emotion" },
        
        { id: "n7", word: "Past", group: "Memory" },
        { id: "n8", word: "Recall", group: "Memory" },
        { id: "n9", word: "Nostalgia", group: "Memory" },
        
        { id: "n10", word: "Vision", group: "Perception" },
        { id: "n11", word: "Sound", group: "Perception" },
        { id: "n12", word: "Touch", group: "Perception" },
        
        { id: "n13", word: "Move", group: "Action" },
        { id: "n14", word: "Speak", group: "Action" }
    ],
    links: [
        // Subsector internal loops
        { source: "n1", target: "n2" }, { source: "n2", target: "n3" }, { source: "n3", target: "n1" },
        { source: "n4", target: "n5" }, { source: "n4", target: "n6" },
        { source: "n7", target: "n8" }, { source: "n8", target: "n9" },
        { source: "n10", target: "n11" }, { source: "n11", target: "n12" },
        { source: "n13", target: "n14" },
        
        // Cross-sector neural associations
        { source: "n1", target: "n8" }, // Cognition -> Recall
        { source: "n4", target: "n9" }, // Feeling -> Nostalgia
        { source: "n10", target: "n1" }, // Vision -> Cognition
        { source: "n6", target: "n13" }, // Fear -> Move
        { source: "n2", target: "n14" }  // Reason -> Speak
    ]
};