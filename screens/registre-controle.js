import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  StatusBar,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import HTML from 'react-native-render-html';
import { MaterialCommunityIcons } from '@expo/vector-icons';

export default function RegistreControle({ navigation }) {
  const [searchText, setSearchText] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [telephone, setTelephone] = useState([]);
  const [ordinateur, setOrdinateur] = useState([]);
  const [moto, setMoto] = useState([]);
  const [papier, setPapier] = useState([]);
  const [count, setCount] = useState(0);

  const { width: windowWidth } = useWindowDimensions();
  const ignoredDomTags = ['o:p', 'v:shape', 'v:shapetype', 'u1:p', 'font', 'color'];

  useEffect(() => {
    getTelephone();
    getOrdinateur();
    getMoto();
    getNombreNotification();
    const intervalId = setInterval(getNombreNotification, 1000);
    return () => clearInterval(intervalId);
  }, []);

  const handleSearch = () => {
    if (!searchText) {
      setErrors({
        searchText: 'Veuillez renseigner obligatoirement ce champ',
      });
      return;
    }

    setIsSubmitting(true);
    fetch('https://rouah.net/api/registre-controle.php', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        matricule: searchText,
      }),
    })
      .then((response) => response.json())
      .then((result) => {
        setMessage(result);
        setIsSubmitting(false);
      })
      .catch((error) => {
        setError(error);
        setIsSubmitting(false);
        Alert.alert('Erreur', 'Une erreur est survenue lors de la recherche.');
      });
  };

  const getTelephone = () => {
    fetch('https://rouah.net/api/information-telephone.php', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })
      .then((response) => response.json())
      .then((result) => {
        setTelephone(result);
      })
      .catch((error) => {
        Alert.alert('Erreur', 'Impossible de charger les données des téléphones.');
      });
  };

  const getOrdinateur = () => {
    fetch('https://rouah.net/api/information-ordinateur.php', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })
      .then((response) => response.json())
      .then((result) => {
        setOrdinateur(result);
      })
      .catch((error) => {
        Alert.alert('Erreur', 'Impossible de charger les données des ordinateurs.');
      });
  };

  const getMoto = () => {
    fetch('https://rouah.net/api/information-moto.php', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })
      .then((response) => response.json())
      .then((result) => {
        setMoto(result);
      })
      .catch((error) => {
        Alert.alert('Erreur', 'Impossible de charger les données des motos.');
      });
  };

  const getNombreNotification = () => {
    fetch('https://rouah.net/api/nombre-objet-disparus.php', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    })
      .then((response) => response.json())
      .then((result) => {
        setCount(result);
      })
      .catch((error) => {
        Alert.alert('Erreur', 'Impossible de charger le nombre de notifications.');
      });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar backgroundColor="white" barStyle="dark-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.inner}>
            <View style={styles.horizontalContainer}>
              <TouchableOpacity
                style={styles.appButton2}
                onPress={() => {
                  if (ordinateur.length === 0) {
                    Alert.alert('Information', 'Aucune donnée disponible pour les ordinateurs.');
                  } else {
                    Alert.alert(
                      ordinateur[0]?.titre || 'Aucun titre',
                      ordinateur[0]?.details || 'Aucun contenu'
                    );
                  }
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="laptop" size={24} color="black" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.appButton2}
                onPress={() => {
                  if (telephone.length === 0) {
                    Alert.alert('Information', 'Aucune donnée disponible pour les téléphones.');
                  } else {
                    Alert.alert(
                      telephone[0]?.titre || 'Aucun titre',
                      telephone[0]?.details || 'Aucun contenu'
                    );
                  }
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="phone" size={24} color="black" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.appButton2}
                onPress={() => {
                  if (moto.length === 0) {
                    Alert.alert('Information', 'Aucune donnée disponible pour les motos.');
                  } else {
                    Alert.alert(
                      moto[0]?.titre || 'Aucun titre',
                      moto[0]?.details || 'Aucun contenu'
                    );
                  }
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="motorbike" size={24} color="black" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.appButton2}
                onPress={() => {
                  navigation.navigate('Liste objets disparus');
                }}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons name="bell" size={24} color="black" />
                {count > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationText}>
                      {count > 99 ? '99+' : count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <Image
              source={require('../assets/logo-original.png')}
              style={styles.logo}
              resizeMode="contain"
            />

            <Text style={styles.message}>Registre de controle</Text>

            {/* Champ Utilisateur */}
            <View style={styles.inputContainer}>
              <Text style={[styles.label, { color: '#555' }]}>
                Saisir l'identifiant
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Saisir l'identifiant de l'appareil"
                value={searchText}
                onChangeText={(text) => {
                  setSearchText(text);
                  if (text) {
                    setErrors({ searchText: '' });
                  }
                }}
              />
              {errors.searchText && (
                <Text style={styles.errorText}>{errors.searchText}</Text>
              )}
            </View>

            {isSubmitting && <ActivityIndicator size="large" color="#fa4447" />}

            <TouchableOpacity
              style={styles.btn}
              onPress={handleSearch}
              disabled={isSubmitting}
            >
              <Text style={styles.buttonText}>Rechercher</Text>
            </TouchableOpacity>

            <View style={styles.thoughtsContainer}>
              {message ? (
                <HTML
                  source={{ html: message }}
                  contentWidth={windowWidth}
                  ignoredDomTags={ignoredDomTags}
                />
              ) : (
                <Text style={styles.noMessageText}>Aucun résultat à afficher</Text>
              )}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center', // Center content vertically
    alignItems: 'center', // Center content horizontally
  },
  inner: {
    padding: 24,
    alignItems: 'center',
    width: '100%', // Ensure the inner view takes full width
  },
  logo: {
    width: 150,
    height: 125,
    marginBottom: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  message: {
    marginBottom: 20,
    fontSize: 16,
    color: '#403b3b',
    textAlign: 'center',
    fontWeight: 'bold',
  },
  inputContainer: {
    width: '100%',
    marginBottom: 15,
    position: 'relative',
  },
  label: {
    position: 'absolute',
    left: 12,
    top: -8,
    backgroundColor: 'white',
    paddingHorizontal: 4,
    fontSize: 12,
    zIndex: 1,
  },
  input: {
    width: '100%',
    padding: 12,
    borderWidth: 1,
    borderColor: '#bbb',
    borderRadius: 8,
    zIndex: 0,
  },
  errorText: {
    color: 'red',
    marginTop: 4,
    fontSize: 12,
  },
  btn: {
    width: '100%',
    padding: 14,
    backgroundColor: '#fa4447',
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  thoughtsContainer: {
    width: '100%',
    marginTop: 10,
    marginBottom:60
  },
  noMessageText: {
    fontSize: 16,
    color: '#403b3b',
    textAlign: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: 8,
    backgroundColor: 'red',
    borderRadius: 50,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  horizontalContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end', // Align buttons to the right
    alignItems: 'center',
    //width: '100%', // Take full width to align properly
    marginBottom: 30, // Space below the button row
  },
  appButton2: {
    marginLeft: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});