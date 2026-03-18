import ForceGraph3D from '3d-force-graph';
import SpriteText from 'three-spritetext';
import { initialData, sectorColors } from './data.js';

// --- WebAudio API Sound Effects ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    if (type === 'select') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    } else if (type === 'add') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.2);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.2);
    }
}

// --- State Management ---
let graphData = { nodes: [...initialData.nodes], links: [...initialData.links] };
let selectedNode = null;
const highlightNodes = new Set();
const highlightLinks = new Set();

// --- Initialization ---
const elem = document.getElementById('graph-container');
const Graph = ForceGraph3D()(elem)
    .backgroundColor('#050508')
    .graphData(graphData)
    .nodeThreeObject(node => {
        const sprite = new SpriteText(node.word);
        sprite.color = '#ffffff';
        sprite.backgroundColor = getGroupColor(node.group);
        sprite.padding = [4, 8];
        sprite.borderRadius = 6;
        sprite.textHeight = 5;
        sprite.material.depthWrite = false; // prevents rendering glitches with transparent sprites
        node.__sprite = sprite; // Save reference for fast updates
        return sprite;
    })
    .linkWidth(link => highlightLinks.has(link) ? 2 : 0.5)
    .linkColor(link => highlightLinks.has(link) ? '#ffffff' : 'rgba(255,255,255,0.1)')
    .linkDirectionalParticles(link => highlightLinks.has(link) ? 3 : 0)
    .linkDirectionalParticleWidth(1.5)
    .linkDirectionalParticleSpeed(0.006)
    .onNodeClick(node => handleNodeSelect(node))
    .onBackgroundClick(() => handleNodeSelect(null));

// Limit camera rotation to avoid confusing upside-down views on mobile
Graph.controls().minPolarAngle = 0.1;
Graph.controls().maxPolarAngle = Math.PI - 0.1;

// Custom Forces to ensure "Subsector Formation" visual clustering
// Links connecting the same subsector are much shorter, naturally clustering them.
Graph.d3Force('link').distance(link => {
    return link.source.group === link.target.group ? 25 : 80;
});
Graph.d3Force('charge').strength(-120);

// Set initial camera position slightly further away for overview
Graph.cameraPosition({ x: 0, y: 0, z: 250 });

// --- Logic ---

function getGroupColor(groupName) {
    if (!sectorColors[groupName]) {
        // Generate a vibrant color for new subsectors
        const hue = Math.floor(Math.random() * 360);
        sectorColors[groupName] = `hsl(${hue}, 80%, 60%)`;
    }
    return sectorColors[groupName];
}

function updateVisualStates() {
    graphData.nodes.forEach(node => {
        const sprite = node.__sprite;
        if (!sprite) return;
        const isTarget = highlightNodes.size === 0 || highlightNodes.has(node);
        const isMainSelected = node === selectedNode;
        
        sprite.textHeight = isMainSelected ? 7 : (isTarget ? 5 : 4);
        sprite.material.opacity = isTarget ? 1 : 0.15;
    });

    // Update link appearances
    Graph.linkWidth(Graph.linkWidth())
         .linkColor(Graph.linkColor())
         .linkDirectionalParticles(Graph.linkDirectionalParticles());
}

function handleNodeSelect(node) {
    if(node) playSound('select');
    selectedNode = node;
    highlightNodes.clear();
    highlightLinks.clear();

    document.getElementById('instructions').classList.add('fade-out');

    if (node) {
        highlightNodes.add(node);
        graphData.links.forEach(link => {
            if (link.source.id === node.id || link.target.id === node.id) {
                highlightLinks.add(link);
                highlightNodes.add(link.source);
                highlightNodes.add(link.target);
            }
        });

        // Focus camera
        const distance = 100;
        const distRatio = 1 + distance / Math.hypot(node.x, node.y, node.z);
        const newPos = (node.x || node.y || node.z) 
            ? { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio }
            : { x: 0, y: 0, z: distance };
        Graph.cameraPosition(newPos, node, 1200);
        
        showUI(node);
    } else {
        hideUI();
    }
    
    updateVisualStates();
}

// --- UI Rendering ---

const uiPanel = document.getElementById('ui-panel');
const wordEl = document.getElementById('node-word');
const groupEl = document.getElementById('node-group');
const assocList = document.getElementById('assoc-list');

function showUI(node) {
    wordEl.innerText = node.word;
    groupEl.innerText = node.group;
    groupEl.style.backgroundColor = getGroupColor(node.group);
    
    document.getElementById('new-word').value = '';

    // Populate associations
    assocList.innerHTML = '';
    const neighbors = [];
    graphData.links.forEach(l => {
        if (l.source.id === node.id) neighbors.push(l.target);
        if (l.target.id === node.id) neighbors.push(l.source);
    });

    if(neighbors.length === 0) {
        assocList.innerHTML = '<span style="color: gray; font-size: 13px; font-style: italic; padding: 8px 0;">No associations yet</span>';
    }

    neighbors.forEach(n => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.style.borderColor = getGroupColor(n.group);
        chip.innerText = n.word;
        chip.onclick = () => handleNodeSelect(n);
        assocList.appendChild(chip);
    });

    uiPanel.classList.remove('hidden');
}

function hideUI() {
    uiPanel.classList.add('hidden');
}

// --- Add Association Logic ---

document.getElementById('btn-add').addEventListener('click', async () => {
    if (!selectedNode) return;
    
    const wordInput = document.getElementById('new-word').value.trim();
    if (!wordInput) return;

    const btn = document.getElementById('btn-add');
    btn.disabled = true;
    btn.innerText = 'Neural Synthesis...';

    try {
        const existingGroups = Object.keys(sectorColors);
        
        const completion = await websim.chat.completions.create({
            messages: [
                {
                    role: "system",
                    content: `You are the Vector Brain's auto-classification system.
The user is adding a new concept connected to an existing one.
Categorize the new concept. Prevent 'overfitting' by creating a new category if it doesn't fit well into the existing ones, but reuse existing ones if it's a good match.
Respond directly with JSON, following this schema:
{
  "word": "Formatted Concept Name (Title Case)",
  "group": "Category Name (Title Case)"
}`
                },
                {
                    role: "user",
                    content: `Source Concept: "${selectedNode.word}" (Category: ${selectedNode.group})\nNew Concept to Add: "${wordInput}"\nExisting Categories: ${existingGroups.join(', ')}`
                }
            ],
            json: true
        });

        const result = JSON.parse(completion.content);
        const finalWord = result.word || wordInput;
        const finalGroup = result.group || selectedNode.group;

        playSound('add');

        // Check if word already exists (case-insensitive)
        let targetNode = graphData.nodes.find(n => n.word.toLowerCase() === finalWord.toLowerCase());
        
        if (!targetNode) {
            // Form new node and visual subsector element
            targetNode = { 
                id: 'n_' + Math.random().toString(36).substr(2, 9), 
                word: finalWord, 
                group: finalGroup 
            };
            graphData.nodes.push(targetNode);
        }

        // Check if link already exists
        const linkExists = graphData.links.find(l => 
            (l.source.id === selectedNode.id && l.target.id === targetNode.id) ||
            (l.target.id === selectedNode.id && l.source.id === targetNode.id)
        );

        if (!linkExists) {
            graphData.links.push({ source: selectedNode.id, target: targetNode.id });
        }

        // Update Graph Data to trigger physics simulation
        Graph.graphData({ nodes: graphData.nodes, links: graphData.links });
        
        // Auto-select the original node to refresh UI and particles
        setTimeout(() => {
            const updatedNode = graphData.nodes.find(n => n.id === selectedNode.id);
            handleNodeSelect(updatedNode);
        }, 100);
    } catch (e) {
        console.error("AI Error:", e);
    } finally {
        btn.disabled = false;
        btn.innerText = 'AI: Synthesize & Tag';
        document.getElementById('new-word').value = '';
    }
});

// Adjust canvas on resize
window.addEventListener('resize', () => {
    Graph.width(window.innerWidth);
    Graph.height(window.innerHeight);
});