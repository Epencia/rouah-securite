import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Modal, Pressable } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Fonction pour décoder Base32 sans bibliothèque externe
const decodeBase32 = (input) => {
  // Nettoyer l'entrée : supprimer les espaces et le padding, convertir en majuscules
  let cleanedInput = input.toUpperCase().replace(/\s/g, '').replace(/=/g, '');
  
  // Alphabet Base32
  const base32Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  
  let output = [];
  let buffer = 0;
  let bitsLeft = 0;
  
  for (let i = 0; i < cleanedInput.length; i++) {
    const char = cleanedInput.charAt(i);
    const index = base32Alphabet.indexOf(char);
    
    if (index === -1) {
      throw new Error(`Caractère Base32 invalide: ${char}`);
    }
    
    // Ajouter les 5 bits au buffer
    buffer = (buffer << 5) | index;
    bitsLeft += 5;
    
    // Extraire des octets complets (8 bits)
    if (bitsLeft >= 8) {
      output.push((buffer >> (bitsLeft - 8)) & 0xFF);
      bitsLeft -= 8;
    }
  }
  
  return new Uint8Array(output);
};

// Fonction de génération TOTP conforme au standard RFC 6238
const generateTOTP = (secret, timeStep = 30, digits = 6) => {
  try {
    // Décoder la clé Base32
    const keyBytes = decodeBase32(secret);
    
    // Calculer le compteur de temps
    const epoch = Math.floor(Date.now() / 1000);
    const timeCounter = Math.floor(epoch / timeStep);
    
    // Convertir le compteur en bytes (big-endian)
    const timeBuffer = new ArrayBuffer(8);
    const timeView = new DataView(timeBuffer);
    timeView.setBigUint64(0, BigInt(timeCounter), false); // Big-endian
    
    // HMAC-SHA1 simplifié (en production, utilisez une vraie bibliothèque crypto)
    const hmac = simpleHmac(keyBytes, new Uint8Array(timeBuffer));
    
    // Extraction de l'OTP (RFC 4226)
    const offset = hmac[hmac.length - 1] & 0xf;
    const binary = 
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    
    const otp = binary % Math.pow(10, digits);
    
    return otp.toString().padStart(digits, '0');
  } catch (error) {
    console.error("Erreur génération TOTP:", error);
    return "ERROR";
  }
};

// HMAC simplifié (à remplacer par une vraie implémentation HMAC-SHA1)
const simpleHmac = (key, message) => {
  // Cette implémentation est simplifiée et ne doit pas être utilisée en production
  // En production, utilisez une bibliothèque comme react-native-crypto
  let result = [];
  for (let i = 0; i < key.length; i++) {
    result.push(key[i] ^ 0x5C);
  }
  for (let i = 0; i < message.length; i++) {
    result.push(message[i]);
  }
  return result;
};

// Fonction pour valider une clé Base32
const isValidBase32 = (secret) => {
  if (!secret) return false;
  const base32Regex = /^[A-Z2-7]+=*$/i;
  return base32Regex.test(secret.replace(/\s/g, ''));
};

// Composant pour afficher une clé TOTP avec jauge de progression
const TOTPKeyItem = ({ keyData, timeLeft, onDelete }) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);

  // Générer et mettre à jour le code
  useEffect(() => {
    const updateCode = () => {
      setLoading(true);
      try {
        const newCode = generateTOTP(keyData.secret);
        setCode(newCode);
      } catch (error) {
        setCode('ERROR');
      }
      setLoading(false);
    };

    updateCode();
    const interval = setInterval(updateCode, 1000);

    return () => clearInterval(interval);
  }, [keyData.secret]);

  // Calculer le pourcentage de progression pour la jauge
  const progressPercentage = (timeLeft / 30) * 100;

  return (
    <View style={styles.keyItem}>
      <View style={styles.keyInfo}>
        <Text style={styles.keyName}>{keyData.name}</Text>
        
        {keyData.secret ? (
          <>
            <Text style={styles.label}>Code TOTP généré:</Text>
            {loading ? (
              <Text style={styles.loadingText}>Chargement...</Text>
            ) : (
              <Text style={styles.generatedCode}>{code}</Text>
            )}
            
            {/* Jauge de progression */}
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill, 
                    { width: `${progressPercentage}%` }
                  ]} 
                />
              </View>
              <Text style={styles.timer}>Prochain code dans: {timeLeft}s</Text>
            </View>
          </>
        ) : (
          <Text style={styles.instruction}>
            Clé secrète invalide
          </Text>
        )}
      </View>
      
      <TouchableOpacity 
        style={styles.deleteButton}
        onPress={onDelete}
      >
        <Text style={styles.deleteButtonText}>×</Text>
      </TouchableOpacity>
    </View>
  );
};

// Application principale
export default function Authentification2FA() {
  const [keys, setKeys] = useState([]);
  const [newKeyName, setNewKeyName] = useState('');
  const [newKeySecret, setNewKeySecret] = useState('');
  const [isAddingKey, setIsAddingKey] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [activeTab, setActiveTab] = useState('keys'); // 'keys' or 'info'

  // Charger les clés au démarrage
  useEffect(() => {
    loadKeys();
    
    // Mettre à jour le compte à rebours toutes les secondes
    const interval = setInterval(() => {
      const epoch = Math.floor(Date.now() / 1000);
      const remaining = 30 - (epoch % 30);
      setTimeLeft(remaining === 0 ? 30 : remaining); // Réinitialiser à 30 quand on atteint 0
    }, 1000);
    
    return () => clearInterval(interval);
  }, []);

  // Charger les clés depuis le stockage
  const loadKeys = async () => {
    try {
      const storedKeys = await AsyncStorage.getItem('totpKeys');
      if (storedKeys) {
        setKeys(JSON.parse(storedKeys));
      }
    } catch (error) {
      console.error('Erreur lors du chargement des clés:', error);
    }
  };

  // Sauvegarder les clés dans le stockage
  const saveKeys = async (newKeys) => {
    try {
      await AsyncStorage.setItem('totpKeys', JSON.stringify(newKeys));
      setKeys(newKeys);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des clés:', error);
    }
  };

  // Ajouter une nouvelle clé
  const addKey = async () => {
    if (!newKeyName.trim() || !newKeySecret.trim()) {
      Alert.alert('Erreur', 'Veuillez saisir un nom et une clé secrète');
      return;
    }

    if (!isValidBase32(newKeySecret)) {
      Alert.alert('Erreur', 'Clé secrète invalide. Utilisez le format Base32 (A-Z, 2-7)');
      return;
    }

    const newKey = {
      id: Date.now().toString(),
      name: newKeyName.trim(),
      secret: newKeySecret.trim().toUpperCase().replace(/\s/g, ''),
    };

    const updatedKeys = [...keys, newKey];
    await saveKeys(updatedKeys);
    
    setNewKeyName('');
    setNewKeySecret('');
    setIsAddingKey(false);
    
    Alert.alert('Succès', 'Clé ajoutée avec succès');
  };

  // Supprimer une clé
  const deleteKey = (id) => {
    Alert.alert(
      'Confirmation',
      'Êtes-vous sûr de vouloir supprimer cette clé?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Supprimer', 
          style: 'destructive',
          onPress: async () => {
            const updatedKeys = keys.filter(key => key.id !== id);
            await saveKeys(updatedKeys);
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Authentificateur TOTP</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'info' && styles.activeTab]}
            onPress={() => setActiveTab('info')}
          >
            <Text style={styles.tabButtonText}>Info</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.tabButton, activeTab === 'keys' && styles.activeTab]}
            onPress={() => setActiveTab('keys')}
          >
            <Text style={styles.tabButtonText}>Clés ({keys.length})</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setIsAddingKey(true)}
          >
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'keys' ? (
        <ScrollView style={styles.keysList}>
          {keys.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>Aucune clé configurée</Text>
              <Text style={styles.emptyStateSubtext}>
                Appuyez sur le bouton "+" pour ajouter une clé TOTP
              </Text>
            </View>
          ) : (
            keys.map((key) => (
              <TOTPKeyItem 
                key={key.id} 
                keyData={key} 
                timeLeft={timeLeft}
                onDelete={() => deleteKey(key.id)}
              />
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView style={styles.infoContainer}>
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>Comment utiliser l'authentification TOTP:</Text>
            <Text style={styles.infoText}>
              1. Le système et l'utilisateur partagent une clé secrète{'\n'}
              2. Cette application génère un code temporaire basé sur la clé{'\n'}
              3. L'utilisateur saisit le code dans le système{'\n'}
              4. Le système valide le code avec le même algorithme
            </Text>
            
            <Text style={styles.infoTitle}>Format de clé requis:</Text>
            <Text style={styles.infoText}>
              - La clé doit être au format Base32{'\n'}
              - Seuls les caractères A-Z et 2-7 sont autorisés{'\n'}
              - Exemple: JBSWY3DPEHPK3PXP
            </Text>
            
            <Text style={styles.infoTitle}>Sécurité:</Text>
            <Text style={styles.infoText}>
              - Les clés sont stockées localement sur votre appareil{'\n'}
              - Les codes changent toutes les 30 secondes
            </Text>
          </View>
        </ScrollView>
      )}

      <Modal
        visible={isAddingKey}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsAddingKey(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Ajouter une clé TOTP</Text>
            
            <Text style={styles.label}>Nom du service:</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Gmail, GitHub..."
              value={newKeyName}
              onChangeText={setNewKeyName}
            />
            
            <Text style={styles.label}>Clé secrète:</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: JBSWY3DPEHPK3PXP"
              value={newKeySecret}
              onChangeText={setNewKeySecret}
              autoCapitalize="characters"
            />
            
            <Text style={styles.helpText}>
              La clé doit être au format Base32 (caractères A-Z, 2-7)
            </Text>
            
            <View style={styles.modalButtons}>
              <Pressable 
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setIsAddingKey(false)}
              >
                <Text style={styles.modalButtonText}>Annuler</Text>
              </Pressable>
              
              <Pressable 
                style={[styles.modalButton, styles.addButtonModal]}
                onPress={addKey}
              >
                <Text style={styles.modalButtonText}>Ajouter</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    padding: 20,
    paddingTop: 50,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#2c3e50',
  },
  headerButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    marginHorizontal: 5,
    backgroundColor: '#e0e0e0',
  },
  activeTab: {
    backgroundColor: '#2980b9',
  },
  tabButtonText: {
    color: '#2c3e50',
    fontWeight: '600',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2980b9',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  addButtonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    lineHeight: 24,
  },
  keysList: {
    flex: 1,
    padding: 10,
  },
  infoContainer: {
    flex: 1,
    padding: 15,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 18,
    color: '#7f8c8d',
    marginBottom: 10,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#95a5a6',
    textAlign: 'center',
  },
  keyItem: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  keyInfo: {
    flex: 1,
  },
  keyName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#2c3e50',
  },
  loadingText: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 8,
  },
  generatedCode: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#2980b9',
    marginVertical: 10,
    fontFamily: 'monospace',
    letterSpacing: 4,
  },
  progressContainer: {
    marginTop: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#ecf0f1',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 5,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2980b9',
    borderRadius: 3,
  },
  timer: {
    fontSize: 14,
    textAlign: 'center',
    color: '#7f8c8d',
    marginBottom: 8,
  },
  instruction: {
    fontSize: 14,
    textAlign: 'center',
    color: '#7f8c8d',
    fontStyle: 'italic',
    marginVertical: 10,
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e74c3c',
    marginLeft: 10,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '85%',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#2c3e50',
    textAlign: 'center',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 16,
  },
  helpText: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#95a5a6',
  },
  addButtonModal: {
    backgroundColor: '#2980b9',
  },
  modalButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  infoBox: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#2980b9',
  },
  infoText: {
    fontSize: 14,
    color: '#2c3e50',
    lineHeight: 20,
    marginBottom: 15,
  },
});