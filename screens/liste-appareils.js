import React, { useEffect, useState, useContext, useMemo } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  FlatList,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  TextInput
} from 'react-native';
import FeatherIcon from 'react-native-vector-icons/Feather';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GlobalContext } from '../global/GlobalState';

export default function ListeAppareils({ navigation }) {
  // State declarations
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [user] = useContext(GlobalContext);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedItems, setExpandedItems] = useState([]);

  // Toggle item expansion
  const toggleItem = (itemId) => {
    setExpandedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId) 
        : [...prev, itemId]
    );
  };

  // Refresh handler
  const handleRefresh = () => {
    setRefreshing(true);
    getListeObjetsDisparus().finally(() => setRefreshing(false));
  };

  // Fetch data with cache
  const getListeObjetsDisparus = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `https://rouah.net/api/liste-appareils.php?matricule=${user.matricule}`
      );
      const newData = await response.json();
      setData(newData);
    } catch (error) {
      setError(error);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch data without cache
  const getListeObjetsDisparus2 = async () => {
    try {
      const response = await fetch(
        `https://rouah.net/api/liste-appareils.php?matricule=${user.matricule}`,
        { headers: { 'Cache-Control': 'no-cache' } }
      );
      const newData = await response.json();
      setData(newData);
    } catch (error) {
      setError(error);
    }
  };

  // Handle validation
  const ValidationDeclarationObjet = async (code, etat) => {
    try {
      const response = await fetch(
        `https://rouah.net/api/validation-declaration-appareils.php?code=${code}&etat=${etat}`,
        {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        }
      );
      const responseJson = await response.json();
      alert(responseJson);
    } catch (error) {
      alert(error.message);
    }
  };

  // Search filter
  const searchItems = useMemo(() => {
    return data.filter(item =>
      [
        item.nom_prenom,
        item.categorie_objet,
        item.marque_objet,
        item.modele_objet,
        item.reference_objet,
        item.code_objet,
        item.etat_objet,
        item.details_objet,
        item.telephone
      ].some(field => 
        field?.toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [data, searchTerm]);

  // Set navigation title and periodic data fetch
  useEffect(() => {
    navigation.setOptions({ title: 'Mes appareils' });
    getListeObjetsDisparus();
    
    const intervalId = setInterval(getListeObjetsDisparus2, 10000);
    return () => clearInterval(intervalId);
  }, []);

  // Render loading state
  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#5500dc" />
      </View>
    );
  }

  // Render error state
  if (error) {
    return (
      <View style={styles.errorContainer}>
        <MaterialCommunityIcons color="#266EF1" name="access-point-off" size={150} />
        <Text style={styles.errorText}>Pas de connexion internet !</Text>
        <TouchableOpacity onPress={handleRefresh} style={styles.retryButton}>
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Main render
  return (
    <View style={styles.container}>
      {data.length > 0 ? (
        <View style={styles.searchBar}>
          <FeatherIcon name="search" size={24} color="gray" style={styles.searchIcon} />
          <TextInput
            style={styles.input}
            placeholder="Rechercher..."
            onChangeText={setSearchTerm}
            value={searchTerm}
          />
        </View>
      ) : (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>Aucune donnée disponible</Text>
        </View>
      )}

      <FlatList
        data={searchTerm ? searchItems : data}
        keyExtractor={(item) => item.code_objet}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        renderItem={({ item }) => (
          <View style={styles.experienceItem}>
            <TouchableOpacity onPress={() => toggleItem(item.code_objet)}>
              <View style={styles.itemHeader}>
                <View style={styles.cardIcon}>
                  <MaterialCommunityIcons
                    color="#007BFF"
                    name={
                      item.categorie_objet === 'Telephone' ? 'phone' :
                      item.categorie_objet === 'Ordinateur' ? 'laptop' :
                      item.categorie_objet === 'Moto' ? 'motorbike' :
                      item.categorie_objet === "Piece d'identite" ? 'file-outline' :
                      'fire-circle'
                    }
                    size={35}
                  />
                </View>
                <View style={styles.userInfo}>
                  <Text style={styles.userName}>{item.marque_objet} {item.modele_objet}</Text>
                  <Text style={styles.userCode}>{item.categorie_objet} - {item.etat_objet}</Text>
                </View>
              </View>

              {expandedItems.includes(item.code_objet) && (
                <View style={styles.expandedContent}>
                  <Text style={styles.description}>Référence : {item.reference_objet}</Text>
                  <Text style={styles.description}>Propriétaire : {item.nom_prenom}</Text>
                  <Text style={styles.description}>Téléphone : {item.telephone}</Text>
                  <Text style={styles.description}>Description : {item.details_objet}</Text>
                  
                  {(item.etat_objet === 'Normal' || item.etat_objet === 'Retrouve') && (
                    <>
                      <TouchableOpacity
                        style={styles.followButton}
                        onPress={() => ValidationDeclarationObjet(item.code_objet, 'Perte')}
                      >
                        <Text style={styles.followButtonText}>Déclaration de perte</Text>
                      </TouchableOpacity>
                      <View style={styles.buttonSpacer} />
                      <TouchableOpacity
                        style={styles.followButton}
                        onPress={() => ValidationDeclarationObjet(item.code_objet, 'Vol')}
                      >
                        <Text style={styles.followButtonText}>Déclaration de vol</Text>
                      </TouchableOpacity>
                      <View style={styles.buttonSpacer} />
                    </>
                  )}
                  {(item.etat_objet === 'Perte' || item.etat_objet === 'Vol') && (
                    <>
                      <TouchableOpacity
                        style={styles.followButton}
                        onPress={() => ValidationDeclarationObjet(item.code_objet, 'Retrouve')}
                      >
                        <Text style={styles.followButtonText}>Déclaration de retrouvaille</Text>
                      </TouchableOpacity>
                      <View style={styles.buttonSpacer} />
                    </>
                  )}
                  <TouchableOpacity
                    style={styles.followButton2}
                    onPress={() => navigation.navigate('Declaration objet', { item })}
                  >
                    <Text style={styles.followButtonText2}>Voir les détails</Text>
                  </TouchableOpacity>
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: 'white',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  errorText: {
    fontSize: 18,
    marginHorizontal: 10,
    marginBottom: 10,
  },
  retryButton: {
    backgroundColor: '#0099cc',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'gray',
  },
  searchIcon: {
    padding: 8,
  },
  input: {
    flex: 1,
    height: 40,
  },
  noDataContainer: {
    marginTop: 25,
    marginHorizontal: 15,
    elevation: 5,
    backgroundColor: 'white',
    borderRadius: 6,
    marginBottom: 5,
  },
  noDataText: {
    margin: 15,
    color: '#888',
    textAlign: 'center',
  },
  experienceItem: {
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 12,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIcon: {
    width: 46,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#007BFF',
    marginRight: 10,
    backgroundColor: 'white',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
  },
  userCode: {
    fontSize: 14,
    color: '#888',
  },
  expandedContent: {
    marginTop: 10,
  },
  description: {
    fontSize: 16,
    textAlign: 'justify',
    marginTop: 5,
  },
  followButton: {
    backgroundColor: '#007BFF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followButtonText: {
    color: 'white',
  },
  followButton2: {
    backgroundColor: 'white',
    borderColor: '#007BFF',
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followButtonText2: {
    color: '#007BFF',
  },
  buttonSpacer: {
    marginBottom: 10,
  },
});