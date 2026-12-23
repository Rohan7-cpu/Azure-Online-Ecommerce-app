// Declarative Jenkinsfile for CloudMart E-Commerce CI/CD Pipeline
// Supports GitHub Webhook trigger, Docker build, Trivy scan, ACR push,
// AKS Staging deployment, manual approval gate, and AKS Production rollout.

pipeline {
    agent any

    triggers {
        githubPush()
    }

    options {
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timestamps()
        disableConcurrentBuilds()
        timeout(time: 45, unit: 'MINUTES')
    }

    environment {
        ACR_LOGIN_SERVER = 'acrcloudmartprod.azurecr.io'
        AKS_RG           = 'rg-cloudmart-prod'
        AKS_CLUSTER      = 'aks-cloudmart-prod'
        BACKEND_IMAGE    = "${ACR_LOGIN_SERVER}/cloudmart-backend"
        FRONTEND_IMAGE   = "${ACR_LOGIN_SERVER}/cloudmart-frontend"
        IMAGE_TAG        = "${env.BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo "Branch: ${env.BRANCH_NAME} | Build: ${env.BUILD_NUMBER}"
            }
        }

        stage('Install & Unit Tests') {
            parallel {
                stage('Backend CI') {
                    steps {
                        dir('backend') {
                            sh 'npm ci'
                            sh 'npm run lint'
                            sh 'npm test'
                            sh 'npm audit --audit-level=high || true'
                        }
                    }
                }
                stage('Frontend CI') {
                    steps {
                        dir('frontend') {
                            sh 'npm ci'
                            sh 'npm test'
                            sh 'npm run build'
                        }
                    }
                }
            }
            post {
                success {
                    archiveArtifacts artifacts: 'frontend/build/**/*,backend/src/db/schema.sql,k8s/**/*', fingerprint: true
                }
            }
        }

        stage('Docker Build') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                sh """
                    docker build -t ${BACKEND_IMAGE}:${IMAGE_TAG} -t ${BACKEND_IMAGE}:latest ./backend
                    docker build -t ${FRONTEND_IMAGE}:${IMAGE_TAG} -t ${FRONTEND_IMAGE}:latest ./frontend
                """
            }
        }

        stage('Container Security Scan (Trivy)') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                sh """
                    trivy image --exit-code 0 --severity MEDIUM,HIGH --no-progress ${BACKEND_IMAGE}:${IMAGE_TAG}
                    trivy image --exit-code 1 --severity CRITICAL --ignore-unfixed --no-progress ${BACKEND_IMAGE}:${IMAGE_TAG}
                    trivy image --exit-code 0 --severity MEDIUM,HIGH --no-progress ${FRONTEND_IMAGE}:${IMAGE_TAG}
                    trivy image --exit-code 1 --severity CRITICAL --ignore-unfixed --no-progress ${FRONTEND_IMAGE}:${IMAGE_TAG}
                """
            }
        }

        stage('Push Images to ACR') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                withCredentials([
                    usernamePassword(credentialsId: 'acr-credentials', usernameVariable: 'ACR_USER', passwordVariable: 'ACR_PASS')
                ]) {
                    sh '''
                        echo "$ACR_PASS" | docker login "$ACR_LOGIN_SERVER" -u "$ACR_USER" --password-stdin
                        docker push "$BACKEND_IMAGE:$IMAGE_TAG"
                        docker push "$BACKEND_IMAGE:latest"
                        docker push "$FRONTEND_IMAGE:$IMAGE_TAG"
                        docker push "$FRONTEND_IMAGE:latest"
                    '''
                }
            }
        }

        stage('Deploy to AKS Staging') {
            when {
                anyOf {
                    branch 'main'
                    branch 'develop'
                }
            }
            steps {
                withCredentials([azureServicePrincipal('azure-sp-cloudmart')]) {
                    sh '''
                        az login --service-principal -u "$AZURE_CLIENT_ID" -p "$AZURE_CLIENT_SECRET" --tenant "$AZURE_TENANT_ID" > /dev/null
                        az aks get-credentials --resource-group "$AKS_RG" --name "$AKS_CLUSTER" --overwrite-existing
                        kubectl apply -f k8s/base/namespaces.yaml
                        cd k8s/overlays/staging
                        kustomize edit set image \
                          acrcloudmartprod.azurecr.io/cloudmart-backend="$BACKEND_IMAGE:$IMAGE_TAG" \
                          acrcloudmartprod.azurecr.io/cloudmart-frontend="$FRONTEND_IMAGE:$IMAGE_TAG"
                        kubectl apply -k .
                        kubectl rollout status deployment/cloudmart-backend -n staging --timeout=180s
                        kubectl rollout status deployment/cloudmart-frontend -n staging --timeout=180s
                    '''
                }
            }
        }

        stage('Manual Approval for Production') {
            when {
                branch 'main'
            }
            steps {
                timeout(time: 24, unit: 'HOURS') {
                    input(
                        message: "Promote CloudMart build #${IMAGE_TAG} from Staging to Production?",
                        ok: 'Approve & Deploy to Production',
                        submitter: 'release-managers,admin'
                    )
                }
            }
        }

        stage('Deploy to AKS Production') {
            when {
                branch 'main'
            }
            steps {
                withCredentials([azureServicePrincipal('azure-sp-cloudmart')]) {
                    sh '''
                        az aks get-credentials --resource-group "$AKS_RG" --name "$AKS_CLUSTER" --overwrite-existing
                        kubectl apply -f k8s/base/namespaces.yaml
                        cd k8s/overlays/production
                        kustomize edit set image \
                          acrcloudmartprod.azurecr.io/cloudmart-backend="$BACKEND_IMAGE:$IMAGE_TAG" \
                          acrcloudmartprod.azurecr.io/cloudmart-frontend="$FRONTEND_IMAGE:$IMAGE_TAG"
                        kubectl apply -k .
                        kubectl rollout status deployment/cloudmart-backend -n production --timeout=180s
                        kubectl rollout status deployment/cloudmart-frontend -n production --timeout=180s
                    '''
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout "$ACR_LOGIN_SERVER" || true'
            cleanWs()
        }
        success {
            echo "Pipeline succeeded for ${env.BRANCH_NAME} #${env.BUILD_NUMBER}"
        }
        failure {
            echo "Pipeline FAILED for ${env.BRANCH_NAME} #${env.BUILD_NUMBER} — inspect console logs & trigger rollback if needed."
        }
    }
}
